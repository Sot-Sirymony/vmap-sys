# Business Requirements Document

> **Document note:** BRD **V103.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V102.0.0. Everything in those documents stays in force unless a requirement below changes it. V103 lets
> people **work directly in the lists and boards**: change a priority, a date or a status where they see it, change
> several records at once and trust the result, and take back any of it. It does not remove a feature, a field or any
> data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 103 for implement UX/UI current System".
>
> **How the request was read:** the request names no topic. This one was chosen because V98 and V100 left it for later:
> "Change status and priority inside every table", "Changing priority and dates inside tables" and a Columns button. Two
> more documents were asked for at the same time: **V104** (coach and admin workspaces) and **V105** (visual consistency
> and the settings pages). V103 does not touch their pages.
>
> **Checked against** `main` at `656531a8`, **by reading the code only**, frontend and server. The app was not opened in
> a browser for this document and nobody was asked. Numbers of presses are counted from the code. Nothing is built yet.
>
> **Built since V102 was written:** V97 to V101 (all phases) and V102 phase 2. V100 phase 4 put the status in the lists of
> tasks, steps and goals, with Undo; **V103 leaves out what it built.** Not merged on 25 Dec 2026: V102 phase 3 (pull request
> #88). **V102.1** (an eye icon that hides items) was merged after this check. Its changes to the list pages were then read
> at `8be2bda3`: it adds an eye and **Show hidden**, and changes nothing V103 asks for.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v103.0.0 · **Status:** Decisions D-103-1 to D-103-8 answered
> (option A each, 26 Dec 2026); phases 2 to 4 built · **Date:** 25 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V103 does |
|---|---|---|
| P-1 | **Changing several records fails badly.** On Tasks and Goals, **Set status** and **Set priority** stop at the first refusal. Some records are changed and some are not; the message names none, and the list still shows the old values | Each record is answered: what changed, what did not, and why. **Try again** for the rest |
| P-2 | **Changing several records cannot be undone.** Since V100 the change of one status has Undo, and since V102 so has archiving several. Setting 20 tasks to Completed has none | One Undo for the whole change |
| P-3 | **A small change can be refused for another reason.** The lists send the whole record to change its priority. The server then checks everything again. The priority of a goal that was completed early cannot be changed, for example | Only the changed field is sent and checked |
| P-4 | **Priority and dates are only text in the tables.** Since V100 the status of a task, step or goal is a button; the values beside it are not. Changing one takes a drawer or a form | Press the value, choose, done |
| P-5 | **Several at once exists on two pages, and not on a phone.** Steps, Dreams, Obstacles and People can only archive several. No page can move several dates, and a phone cannot select in a list at all | The same bar on six lists, with dates, also on a phone |

**P-1 to P-3 are defects**, and so are R-4 and R-5 in section 2.3. They can be corrected without the rest.

### Before and after

| | Today | After |
|---|---|---|
| Change one priority or date from the list, computer | 3 presses and closing the drawer | **2 presses** |
| Lists where the priority can be set for several records | 2 (Tasks, Goals) | **5** (Obstacles: severity) |
| Lists where a date can be set for several records | 0 | **4** |
| One of 5 records is refused | A message, no names, an old list | **"4 of 5 changed"**, the one with its reason, **Try again** |
| Take back a change of 5 records | Record by record, by hand | **1 press** |
| Select several on a phone | Not possible in a list | **Possible** |

"After" is what the requirements ask for. It was not tried.

### About writing a V103 now

V102 advised **not to write a V103** before phase 2 of V100, V101 and V102 is in use. The product owner asked for it, so it is
written. All three are merged now. Whether people already use them is not known: the CHANGELOG still marks their acceptance
tests (UAT) as "to do". So V103 rests on the code, not on what people said. **It should not jump the queue:** phase 2, the
defects, comes after V102 phase 3, which is built and waits as a pull request (section 9). Phases 3 and 4 should be looked
at again after the short round of acceptance tests that V102 advises.

## 2. Project Background

### 2.1 What exists already

| Built in | What | Used here |
|---|---|---|
| FR-29.4, V68 | Tick boxes and a bar for the selected rows (`DataTable.tsx`); **Set status** and **Set priority** on Tasks and Goals; planning several tasks for a week | Becomes one shared bar |
| V86 | Status sheet on a phone for tasks, steps and goals; Blocked asks for the reason | Model for the phone |
| V47 | The Tree: status in the row, "Saved" beside the row for 2 seconds, a refusal on the row with **Try again** | Model for saving in a list |
| V94 | Archiving several: "3 of 5 archived.", names, reasons, **Try again** (`BulkArchiveAction`, `utils/bulkResult.ts`) | The same behaviour for every change |
| V98, phase 2 | One toolbar; search, filters, sorting and page in the address | Selection follows its rules |
| V102, phase 2 | Undo by a request of its own, with the exact records | Model for Undo of a change |
| V48, V70 | A **Columns** button on Obstacles and on the helpers table | See D-103-8 |
| **V100, phase 4** | `StatusMenuButton` in the lists of tasks, steps and goals on a computer; Blocked asks for the reason; `useStatusUndo`: Undo after one change of status, until the message is closed or the page changes; the changed row stays in its place | The model for every control and message here. V103 does not ask for it again |

### 2.2 What can be changed in a list today, on a computer

| List | Status | Priority | Date | For several records |
|---|---|---|---|---|
| Tasks | List and board, with Undo | No | No | Status, priority, planned week, archive |
| Goals | List and board, with Undo | No | No | Status, priority, archive |
| Steps | List and board, with Undo | No | No | Archive |
| Dreams | Board, no Undo | No | No | Archive |
| Obstacles | Board, no Undo | Severity: no | Has none | Archive |
| People | Board, no Undo (the table shows a stage) | Has none | Has none | Archive |

In the record drawer (tasks, steps, goals) priority and dates save at once. That works well, but each change opens and
closes a drawer. For dreams the way is the edit form.

### 2.3 Changing several records, from the code

`TasksBoardPage.tsx` (`applyBulk`) and `GoalsPage.tsx` (`handleBulkApply`, `handleBulkPriority`) send one request for
each record at the same time and wait for all with `Promise.all`.

| ID | Found | Effect |
|---|---|---|
| R-1 | The first refusal ends the wait. The list is not loaded again and the selection stays | Records that were saved still show their old value |
| R-2 | The page shows the server's sentence only, such as "Blocked tasks must include a blocker reason." | Nobody knows which records it means, or how many were saved |
| R-3 | **Blocked** for several tasks never asks for a reason, and leaving Blocked never asks "What changed?" | Refused for every task that has no reason stored; the note in the history is missing. For one task the list asks both |
| R-4 | The board on Tasks does not ask for the reason: a card moved to Blocked, by drag or by its list, is refused when no reason is stored | The list, the phone and the drawer do ask |
| R-5 | Completing goals that still have **open steps** is not asked about: not for several, and not for one in the list or on the board. These calls always say "the person confirmed it" (`updateGoalStatus` in `goalApi.ts`) | The goals are completed without a word. Only the drawer asks first |
| R-6 | Rows stay selected when a filter or search hides them. The bar says "5 selected" while 2 are in view | Records are changed that nobody sees |
| R-7 | Archived rows in the selection are part of the change too | The bar's Archive and Restore already tell them apart |

V94 gave archiving, restoring and deleting several records the right behaviour, and left status and priority out.

### 2.4 The whole record is sent for one field

There are small server calls for the **status**, but none for priority and dates. Lists, Tree, Timeline and drawer send
the whole record (`utils/entityRequests.ts`) as the page loaded it. By the code of the services:

| Situation | What happens when only the priority is changed |
|---|---|
| A goal was completed with open steps, which the person confirmed | **Refused:** "A goal cannot be completed until all steps are completed…" |
| A step has a task that is due after the step's own date | **Refused** because of the date. The task's date is accepted without this check, so such steps can exist |
| A goal or dream that follows its parts has one part with a later date | **Refused** because of the date |
| The record was changed in another tab, or by Claude, since the list was loaded | The newer title, date or status is **overwritten** with the old one. No version is compared |

Dreams, obstacles and people send the whole record even for the status, although the server has a small call for it. The
comments in the code say that there is none; they are out of date.

### 2.5 What Undo has to bring back

The Undo of V100 runs in the browser (`utils/statusChange.ts`). It reads the record again, stops when something else was
changed since, puts back status, progress and the reason for being blocked, and opens the step and goal again that were
completed by it. That is right for one record. For V103 it is not enough:

- It needs two to six requests for each record. For 50 tasks that is slow, and it can stop halfway.
- The time of completion is not kept: undoing a change away from Completed sets it to now (a known limit in the CHANGELOG).
- "Blocked 3 times" on a task counts wrongly. Undo of Blocked leaves the count; Undo of leaving Blocked adds one.
- It covers tasks, steps and goals. An obstacle that is resolved moves the task it blocks back to In Progress; nothing takes
  that back.
- It covers the status only. Moving the date of a late step counts as one more delay, and moving it back does not take the
  count away.

So the server has to do the Undo for several records, and for dates.

### 2.6 Also seen

| ID | Found |
|---|---|
| S-1 | Since V100 a change of status in the lists of tasks, steps and goals no longer loads the list again. Every other change does: several records, dreams, obstacles, people, the drawer, and Undo. While it loads, a grey placeholder shows **above** the list, so the rows move down and up |
| S-2 | `x` selects a row and `j`/`k` move, but no key changes anything. After a tick box is pressed with the mouse, these keys do nothing, because the box counts as a text field |
| S-3 | "Select all" covers one page of the table. There is no way to select all results of a filter |

### Strengths (keep)

- The rules live on the server and hold for every page.
- Select, bar and keyboard are shared code already, and since V100 so are the status button and the message with Undo.
- The question after completing the last task ("mark step completed?") offers and never forces.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-103-1 | A change of several records is never a riddle | In tests, 100% of the records are reported as changed or not changed, with the reason |
| BO-103-2 | No fear of a wrong press | One Undo after every change in a list or board, for one record or many |
| BO-103-3 | Quick upkeep of a plan | Priority, date and status take 2 presses in every list in scope |
| BO-103-4 | One field means one field | Changing one field never changes, overwrites or checks another without need |
| BO-103-5 | The same everywhere | One control for each kind of value and one bar, on six lists, on computer and phone |

How long people need today was not measured. The first acceptance test should time it: "move five late tasks to next
Monday".

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The lists and boards of tasks, goals, steps, dreams, obstacles and people (partners).
- In the row: priority, due or target date, status; for obstacles the severity.
- For several records: the same, and moving dates by days or weeks.
- Rules for blocked, completed and archived records; saving feedback; Undo; keyboard; phone.

**Out of scope**

- What V100 phase 4 built: the status button for one task, step or goal, and how its Undo looks and how long it stays.
- Titles, owners, ranks, hours and progress in the row. Title opens the record; the rest is in the drawer.
- The Tree, the Timeline, Today and the Dashboard; vision areas, helpers, resources and requests.
- Coach and admin pages (V104); colours, badge shapes, type sizes and settings pages (V105).
- New statuses, new fields, and other rules for completing work.
- Moving several records to another parent.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-103-1 | Server calls that change named fields of one or many records, and undo it |
| DL-103-2 | Shared controls for priority, date and status, used in tables, boards and phone cards |
| DL-103-3 | One bar for selected records on six lists |
| DL-103-4 | Selecting on a phone; keys for the three changes; Columns |
| DL-103-5 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v103.csv`), `docs/UAT_V103.md` |

## 5. Assumptions & Constraints

### Assumptions

- **Assumption:** people often change priority and dates of several tasks in one sitting, for example after a weekly
  review. This was not measured.
- **Assumption:** V102 phase 3 (#88) is merged before V103 is built.
- How many records people select at once: `[TBC]`. The limit of 100 (FR-103-05) is a guess.

### Constraints

- The stack does not change. No new library. **No migration is expected.**
- Existing calls of the API go on working (API version 1).
- The rules on the server decide. The browser may explain them earlier, never replace them.
- The titles keep their room (V96, V97): the new controls must fit in the columns of today.
- `TasksBoardPage.tsx` has 1,066 lines. The new behaviour lives in shared code.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

**Answers.** On 26 December 2026 the product owner chose option **A** for all eight, after phases 2 to 4 were built on
those options. One part of D-103-2 was not followed: phases 3 and 4 were built before the round of acceptance tests that
option A puts first. Those tests are still to do.

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-103-1 | How much of this to build? | **A.** All, in three building phases. **B.** Phases 2 and 3 (several records, and the values in the row), without phone selection and Columns. **C.** Only phase 2, the defects P-1 to P-3. | **A**, with a stop after each phase | **A** |
| D-103-2 | When? | **A.** Phase 2 directly after V102 phase 3 (#88); phases 3 and 4 after the round of acceptance tests that V102 advises. **B.** Everything after those tests. | **A**: phase 2 corrects defects and needs no opinion; for the rest, people should first try the new status button | **A** |
| D-103-3 | How is one field saved? | **A.** A small new server call that changes only the named fields and compares the old value; the server also does the Undo. **B.** The whole record, as today, with the Undo of V100 in the browser. | **A**: **B** keeps the refusals and the overwriting of section 2.4 and the gaps of section 2.5 | **A** |
| D-103-4 | May priority and date of a **completed** record be changed in the row? | **A.** No: they are plain text there. The drawer still allows it, and setting the status back opens them again. **B.** Yes, as for open records. | **A**: it protects finished work from a slip; corrections stay possible | **A** |
| D-103-5 | Several tasks to **Blocked**? | **A.** VMS asks once for the reason and saves it on each task that has none. **B.** Blocked is not offered for several. | **A**: one cause often stops several tasks, for example "waiting for the budget" | **A** |
| D-103-6 | Ask before changing several? | **A.** No question, because Undo exists; only from 20 records on, and where a rule needs an answer. **B.** Always ask. | **A**: the same idea as archiving one task since V102 | **A** |
| D-103-7 | Select several on a phone? | **A.** Yes, by **Select** in the list's toolbar, with a bar at the bottom. **B.** No, computers only, as today. | **A**, as the last phase: a week is often tidied up on a phone (**Assumption**) | **A** |
| D-103-8 | A **Columns** button on Tasks, Goals, Steps and Dreams? | **A.** Yes: all columns of today show at first, and each person can hide some. **B.** No. | **A**: the part exists on two pages; Goals has 12 columns beside the tick box. If time is short, leave this out first | **A** |

## 6. Functional Requirements

The requirements are written for the recommended option of every decision.

### 6.1 WP1 Change named fields, and undo

| ID | Requirement |
|---|---|
| FR-103-01 | A change sends only the kind and number of the record, the field, the value the person saw and the new value. No other field is changed. |
| FR-103-02 | Only rules that concern the changed field are checked (table 6.5). A priority is never refused because of a date. |
| FR-103-03 | When the field has another value on the server than the person saw, nothing is changed for that record. The row shows the present value and says "Changed elsewhere to High. Change it again if you still want to." |
| FR-103-04 | The answer holds the record as saved, and the steps and goals that the server changed with it (section 2.5). The row is updated from the answer. |
| FR-103-05 | One request can change up to 100 records of one kind. Each record is saved on its own; one refusal does not stop the others. For more than 100 the bar says so before anything is sent. |
| FR-103-06 | Undo is a request of its own. It brings back the old value with everything section 2.5 names: progress, completion date, the reason for being blocked, a step or goal that was completed by it, the counts of delays and of being blocked, a task released by an obstacle. The status history keeps both the change and the Undo. |
| FR-103-07 | When something of that was changed again in the meantime, Undo leaves that record as it is and names it. The others are undone. |
| FR-103-08 | There is one way to save and one Undo. The status button, the boards and the phone sheet keep the look and the message of V100 (`useStatusUndo`), and use the new calls behind them. That also closes the gaps of section 2.5 for one record. The boards of dreams, obstacles and people get the same Undo. The record drawer uses the calls for priority and dates too. |

### 6.2 WP2 Several records

| ID | Requirement |
|---|---|
| FR-103-09 | The bar is the same on the six lists: the number selected, **Status**, **Priority** (Obstacles: **Severity**), **Date**, **Archive**, and **Clear selection**. Only what fits the list shows. On Tasks the three planned-week buttons become one **Week** menu. Choosing in a menu applies at once; the **Apply** buttons go. |
| FR-103-10 | **Date** offers a date for all, or **Move by** a number of days or weeks, earlier or later. Records without a date are left out of Move by, and named. |
| FR-103-11 | When all worked: "12 tasks set to High. **Undo**". |
| FR-103-12 | When some did not: "9 of 12 changed", then code, title and reason for the first 10 and "and 2 more" for the rest, with **Try again**, **Undo** and **Close**. The records that failed stay selected. |
| FR-103-13 | For Blocked, VMS asks once "What is blocking them?" (D-103-5). It says how many tasks already have a reason; those keep it. |
| FR-103-14 | Leaving Blocked asks "What changed?" once, and may be left empty, as for one task. |
| FR-103-15 | For Completed, goals with open steps are listed first with their number: **Complete anyway**, **Only the others**, **Cancel**. One goal in the list, on the board or in the phone sheet asks as the drawer does (R-5). |
| FR-103-16 | After completing several tasks, at most one message follows: "All tasks done in 2 steps", with a button to see them. Undo stays in view beside it (FR-100-23). |
| FR-103-17 | Changing the search or a filter removes the rows that are no longer in the list from the selection. The same holds for items hidden with the eye of V102.1. The bar says "3 left the list and are no longer selected". Turning the page keeps the selection, and the bar says how many are on other pages. A change skips archived records in the selection, and priority and date skip completed ones too (D-103-4). The answer says how many. |
| FR-103-18 | When all rows of a page are ticked, the bar offers **Select all 48 results**, up to the limit of FR-103-05. |
| FR-103-19 | From 20 records on, one question names the change and the number (D-103-6). |

### 6.3 WP3 Values in the row

| ID | Requirement |
|---|---|
| FR-103-20 | In the tables, **Priority** is a button like the status button of V100: the badge of today with a small arrow. It opens the four choices with the present one marked. For obstacles the same holds for **Severity**, when that column shows. Choosing saves and closes; Esc or a press outside changes nothing. This holds for every control below. |
| FR-103-21 | **Due** and **Target** open a small window: **Today**, **Tomorrow**, **Next Monday**, **A week later**, and a date field. Where a date may be empty, **No date** is offered too. The cell goes on saying "in 3 days" or "5 days overdue", and the window shows the full date. |
| FR-103-22 | The status of dreams and obstacles, and the stage of people, is the status button of V100. For people it offers the statuses of the board. |
| FR-103-23 | The cards of the boards get the same controls for priority and date. The status list of the card stays. |
| FR-103-24 | On a phone, the date and the priority on the card open a sheet in the style of the V86 status sheet. A priority of Low or Medium, which the card does not show, is reached from that sheet. |
| FR-103-25 | The new value shows at once, with a quiet "Saving…" when it takes longer than 1 second, then "Saved" for 2 seconds beside it, as in the Tree. |
| FR-103-26 | When it is refused, the old value comes back, and the reason stands under the row with **Try again** and, where one exists, the way out (table 6.5). It stays until it is closed. |
| FR-103-27 | The list is not cleared or pushed down while it loads again (S-1). As V100 does for the status (FR-100-24), a row stays in its place after a change of priority or date, also when it no longer fits the filter or the sorting, until the list is loaded anew. |
| FR-103-28 | Every change in the row offers Undo in the message of V100, bottom left, until it is closed or the page changes (D-100-5). A second change to the same row replaces the first message. |

### 6.4 WP4 Keyboard, phone selection and Columns

| ID | Requirement |
|---|---|
| FR-103-29 | With the focus on a row or card: `s` opens the status, `p` the priority, `d` the date. In the choices, arrow keys and Enter work, and the focus returns to the row. The keys do nothing in a text field or without a focused row, and `g` then `s`, `p` or `d` still goes to a page. The list of keys (`?`) names the new ones. |
| FR-103-30 | `u` presses the **Undo** of the newest message while the focus is on a row, a card or the page itself. |
| FR-103-31 | `j`, `k`, `x` and the new keys also work after a tick box was pressed with the mouse (S-2). Shift and a press on a second tick box select the rows between. |
| FR-103-32 | On a phone, **Select** in the toolbar shows a tick box on each card and the bar at the bottom, above the menu bar. **Done** or Back leaves it. Dragging is off while selecting. |
| FR-103-33 | **Columns** on Tasks, Goals, Steps and Dreams hides and shows columns; the title and the actions always show. The choice is kept on the device, as on Obstacles. A filter on a hidden column goes on working and stays visible as a chip. |

### 6.5 Rules for each change

The rules exist today, except where "New" is written.

| Change | When | What VMS does |
|---|---|---|
| Any | Archived record | Text only; no control |
| Priority, date | Completed record | **New:** text only in the row, and left out of a change of several (D-103-4). The drawer still allows it |
| Priority, date | Blocked record | Allowed; it stays blocked |
| Date of a task | After the step's date | Saved, as today. **New:** the message adds "This is after the step's date, 12 Jan" with a link to the step |
| Date of a step | Before its latest task | Refused; offers the latest task's date as the earliest one possible |
| Date of a goal or dream that follows its parts | Before its latest step or goal | The same |
| Date | Before the start date of the same step, goal or dream | Refused; offers the start date |
| Status Blocked, task | No reason yet | Asks for it before saving, now also on the board (R-4) |
| Status Completed, goal | Steps still open | Asks to confirm, as in the drawer, now also in the list, on the board and for several (R-5) |
| Status Completed, step | Complex and without tasks | Refused; offers **Add task** |
| Status Active, or priority High or Critical | Moonshot dream that has not passed the decision check | Opens the form with the check, as the board does today for Active |
| Status Resolved, obstacle | No root cause | Asks for it in one field; an obstacle of the kind Partner opens the form for its four questions |
| Status Accepted, obstacle | Fewer than 3 other ways written | Opens the form at that field |
| Status Active, person | Financial or technical support, not checked yet | Opens the form, as on the board today |

For several records at once, a record that would need a form is not changed. It is listed with its reason and a link that
opens it.

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-103-01 | Changing one field answers within 300 ms, and changing 100 tasks within 2 seconds, on the local test database. |
| NFR-103-02 | A person can change and undo only their own records. A test sends the numbers of a second person: nothing changes, and the answer is the one for a missing record. |
| NFR-103-03 | Two changes of tasks in the same step at the same moment leave the right progress on the step and the goal. A test checks it. |
| NFR-103-04 | WCAG 2.2 AA: each control names the record and the present value, such as "Priority of Call the venue: High. Change it"; the result is read out once, also for 100 records; targets are at least 24 × 24 px, on a phone 44 px. |
| NFR-103-05 | At 1,280 px the tables are not wider, and the rows not higher, than before V103, with the same data. |
| NFR-103-06 | Colour never tells a value alone. Light and dark mode and the three interface styles follow DESIGN.md: no coloured rows, one solid button on the page, no movement when the device asks for less. Nothing scrolls the page sideways, at any width from 360 px. |
| NFR-103-07 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-103-1 | A change of one field never changes another field, except where a rule of the method says so. |
| BR-103-2 | After every change of several records, each record is either changed or named with its reason. |
| BR-103-3 | A record that is not in view because of a filter is never changed. |
| BR-103-4 | What one press changes, one press can undo. |

### Data and API

| Item | Change |
|---|---|
| Database | None expected. The answer to a change carries what Undo needs, as in V102 (`POST /archive/undo-restore`) |
| Server, new | `POST /api/v1/record-changes`: up to 100 records, each with kind, id, field, value seen and new value; optional reason, note or confirmation. Answers for each record: saved or refused, with the reason and the code of the rule. `POST /api/v1/record-changes/undo`: the records from that answer. The names are proposals |
| Server, existing | Status and full updates stay as they are, for the forms, the connector and scripts |
| Server, safety | Undo checks owner, present values and rules again. It never trusts the old values from the browser without checking that they fit the record |
| Browser | Shared controls, one bar, one way to save and undo |
| Baselines | `openapi.json` and the contract snapshot are made again. The connector for Claude does not change |

### Examples

A person presses "2 days overdue" in the row of a task:

> **Due date of "Call the venue"** · 22 Dec 2026
> Today · Tomorrow · Next Monday · A week later · [ date ]

The bar for selected tasks, and an answer:

> 12 selected · **Status ▾** · **Priority ▾** · **Date ▾** · **Week ▾** · Archive · Clear selection

> **9 of 12 tasks completed**
> T-014 Call the venue: This task was changed elsewhere to Paused.
> … and 2 more
> **[Try again]** Undo · Close

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-103-01 | I select 5 tasks of which one cannot be changed: I read "4 of 5 changed", which one is left, and why. The list shows the new values. |
| AC-103-02 | I press **Undo** after changing 12 tasks: all 12 are as before, with their progress. |
| AC-103-03 | I complete the last open tasks of a step together and press Undo: the step and the goal are open again too. |
| AC-103-04 | I set several tasks to Blocked: VMS asks once for the reason. A task that had a reason keeps it. |
| AC-103-05 | I select 5 tasks and then filter so that 2 are left: only 2 are selected, and VMS says so. |
| AC-103-06 | I move 4 late tasks by one week: each has its own old date plus 7 days. |
| AC-103-07 | I completed a goal early, with open steps. Its priority is text in the row; in its drawer I can change it, and the goal stays completed. |
| AC-103-08 | In another tab I rename a task. In the first tab I change its priority: the new name stays. |
| AC-103-09 | I change priority and date in the lists of tasks, steps, goals and dreams with 2 presses each, without a form. |
| AC-103-10 | I choose a date for a step before its last task: the old date comes back, and I read why and which date is possible. The row stays where it is. |
| AC-103-11 | Dragging a task card to Blocked asks what is blocking it. Dragging a goal with open steps to Completed asks if I am sure. |
| AC-103-12 | With the keyboard only: I go to a row with `j`, press `p`, choose High, and press `u` to undo it. |
| AC-103-13 | On a phone I change the date of one task, and the priority of three selected tasks. |
| AC-103-14 | I hide the Rank column on Goals; tomorrow it is still hidden. The titles are not narrower than before. |
| AC-103-15 | An obstacle set to Resolved asks for the root cause. The task it blocked goes on, and Undo blocks it again. |
| AC-103-16 | Sorting, dragging, paging, filters in the address, planning a week, archiving and restoring work as before. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-103-1 to D-103-8 | – |
| 2 Several records | WP1 and WP2, on Tasks and Goals first, then the other four lists | Medium, with a server change |
| 3 In the row | WP3, tables, boards and phone cards | Medium |
| 4 Keys, phone, Columns | WP4 | Medium |

If only the defects are wanted (D-103-1 C), phase 2 is limited to Tasks and Goals.

### Order with V98 to V102

The table in V102 stays in force. What is left of it on 25 Dec 2026, with V103 added:

| Order | Build | Why |
|---|---|---|
| 1 | Merge V102 phase 3 (#88) | Built, waiting as a pull request |
| 2 | **V103 phase 2** (several records) | Corrects defects; extends the Undo of V100 |
| 3 | A short round of acceptance tests on the lists | Advised by V102 and not done yet |
| 4 | **V103 phase 3** (in the row) | With what the tests showed |
| 5 | V102 phase 4 | As in V102 |
| 6 | **V103 phase 4** (keys, phone, Columns) | The phone pages of V98 phase 4 are built |

V102.1 is built. It changed the same list pages, so V103 starts from its version of them and keeps the eye and **Show
hidden** as they are.

Other drafts were written at the same time: V104 to V110 (#83 to #86 and #91 to #93). V106 changes Requests and V110 changes import and
reports, so neither asks for what V103 asks for. Their place in the order is for the product owner. Where V105 changes the
badges or the tables' look, V103 uses the result.

### Where the work goes

| Phase | Files |
|---|---|
| 2, server | A new controller and service for record changes; the rules stay in `TaskItemService`, `VisionStepService`, `GoalService`, `DreamService`, `ObstacleService`, `PartnerService`; `ProgressCalculator` for Undo |
| 2, browser | A new shared hook and bar, with `utils/bulkResult.ts`; `useStatusUndo.ts` and `utils/statusChange.ts` (the new calls behind them); `DataTable.tsx` (selection); `TasksBoardPage`, `GoalsPage`, then `StepsPage`, `DreamsPage`, `ObstaclesPage`, `PartnersPage` |
| 3 | New controls in `components/common/`, beside `StatusMenuButton.tsx`; the same six pages; `components/obstacles/obstacleTable.tsx`; `StatusBoard.tsx`, `TaskBoardCard.tsx`; `PhoneCard.tsx`, `PhoneControls.tsx`; `RecordDetail.tsx` (priority and dates); `hooks/useCrudEntity.ts` (`replace` and `asLoaded` for priority and dates too; loading without the placeholder) |
| 4 | `GlobalShortcuts.tsx`, `navShortcuts.ts`, `ShortcutHelp.tsx`; `DataTable.tsx` and `ListToolbar.tsx` (phone); `ColumnsChooser.tsx` |

### Tests to add

- Backend: each line of table 6.5; only the named field changes; an old value; some of many refused; more than 100; Undo
  with each point of section 2.5; Undo after a later change; two people; two changes at once.
- Unit: the bar with all, some and none saved; hidden and archived rows; the keys, also after a tick box; the date choices
  at the end of a month and in the person's own time zone.
- Browser: 2 presses on each list; a refused date; no jump of the row; the phone sheet and selection at 360 and 390 px;
  the width of the tables before and after; the accessibility check in light and dark mode.
- The tests that press **Apply** (`TasksBoardPage.test.tsx`, `GoalsPage.test.tsx`) are changed. Those of V86, V88, V96, V97,
  V98, V100 (`listStatusV100.test.tsx`, `statusUndoV100.e2e.ts`) and V102 must still pass.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Values are changed by accident | Nothing is saved until a choice is made; every change has Undo; completed records are text (D-103-4) |
| 100 records are changed by mistake | The bar names the number; a question from 20 on; one Undo |
| Rules are written twice, on the server and in the browser | The browser asks for a missing reason; every other rule comes from the server's answer |
| `s`, `p` and `d` get in the way of browser or screen reader keys | They work only while a row has the focus (WCAG 2.1.4); tried with a real screen reader |
| Built without knowing whether people need it | D-103-2 A: acceptance tests before phase 3 |
| The Undo of V100 is new, and V103 changes what is behind it | Its tests stay as they are and must pass; the message and the button do not change |
| More approved documents than can be built | D-103-1 C is a complete answer: it corrects the defects only |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-103-1 to D-103-8; accepts each phase |
| UAT testers | One person with more than 30 tasks; one who works with the keyboard; one who uses a phone |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V103

| Candidate | Why not now |
|---|---|
| Renaming in the table | A press on the title opens the record; two meanings for one press confuse. The drawer and the Tree rename already |
| Progress and hours in the row | Progress has its own log and rules for steps and goals; the drawer, the Tree and the phone sheet have it |
| Moving several records to another step or goal | Useful, but it changes order, dates and obstacles; the Tree moves single records |
| Moving a step's date together with its tasks from the list | The Timeline does this |
| Coach and admin tables; the look of badges and headers | V104 and V105 |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-103-1 to D-103-8: option A each. Acceptance of the phases still to do | 26 Dec 2026 |
