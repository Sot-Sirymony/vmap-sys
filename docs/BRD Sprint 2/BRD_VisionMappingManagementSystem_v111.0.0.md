# Business Requirements Document

> **Document note:** BRD **V111.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V102.1.0. Everything in those documents stays in force unless a requirement below changes it. V111 is about
> **planning in time**: which day it is, what to do when the plan falls behind, and how the week reaches the day. It
> does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 111 for implement UX/UI current System".
>
> **How the request was read:** the product owner **named no topic**. This one was **assigned**, so that V103 to V111,
> written at the same time, do not say the same things twice. V111 covers Today, the Timeline, undated steps, Build my
> plan with the Dream Coach's start page, and the time zone of reminders. Section 11 lists what was left out and why.
>
> **Checked against** `main` at `656531a8`, by **reading the code only**. The running app was **not** used, nothing was
> measured, and no person was asked. Lines are those of that commit. Every "today" below is what the code does; every
> "after" is what the requirements ask for. Nothing is built yet.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v111.0.0 · **Status:** Draft. Decisions D-111-1 to D-111-6 are
> **open** and wait for the product owner; **not built** · **Date:** 25 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V111 does |
|---|---|---|
| P-1 | **VMS has more than one "today".** The Today page uses the day of the browser, the Daily Log a saved time zone, reminders another saved one, and the Dashboard, the menu numbers, repeating tasks and Build my plan the clock of the server. For a person far from the server's time zone they disagree for some hours of every day | One time zone for each person, used everywhere |
| P-2 | **When the plan falls behind, only a mouse can move it as a whole.** A goal with its steps and tasks can be dragged on the Timeline, but not on a phone or tablet, not by keyboard, and a dream not at all. The connector for Claude can already do it (`shift_dates`); the app cannot | **Move the plan**: choose, look, move, Undo, on every device |
| P-3 | **The plan for the week does not reach the day.** A task can be planned for this week, but Today and Plan my day look only at its due date. Planned for this week and due in three weeks, it is on neither | Planned work shows on Today |
| P-4 | **Steps with no date is a bare form.** Each step is typed and saved alone, the whole list loads again after each one, and there is no suggestion and no Undo. Build my plan has "Suggest dates"; this page does not | Suggested dates, seen first and saved together |
| P-5 | **Moving an item does not always tell the truth.** Catch up counts an item as moved before the server has answered, and says "All sorted" also when it was refused. A task moved past the end of its step gives no word on Today | Honest results, and one press to move the step too |
| P-6 | **A plan in progress is hard to find again.** Drafts are kept for each dream, but the page Build my plan shows only the current dream. Text typed on the Dream Coach's start page is lost on leaving | All drafts in one list; typed text is kept |

**P-1 and P-5 are defects.** They can be corrected without waiting for the rest. P-2 is the largest gain: falling behind
is normal, and moving a plan item by item is the moment when people stop planning (**Assumption**).

### Before and after

| | Today | After |
|---|---|---|
| Rules that decide which day it is | 4: browser, Daily Log zone, reminder zone, server | **1** |
| Ways to move a goal with all under it, without a mouse | None in the app | **On every device** |
| Move a whole dream later | Not possible in the app | **Possible, with a look first and Undo** |
| Task planned for this week, due in 3 weeks, on Today | Not there | **There, marked "Planned this week"** |
| Presses of Save to date 10 steps | 10 | **1, when the suggestions fit** |
| Result of Catch up when a move was refused | Counted as moved | **Named as not moved** |
| Drafts shown on Build my plan | The current dream's button only | **All drafts** |

### Is this the right time?

V102 advised to write no further BRD before phase 2 of V100, V101 and V102 is in use. This one was asked for anyway. V98 to
V101 are now on `main`, except for the round with people in V99; V102 phases 3 and 4 and V102.1 are still to build, and
V103 to V110 are being decided. **Recommendation:** correct P-1 and P-5 soon, and let the rest wait in line (section 9).

## 2. Project Background

### 2.1 Which day is it? (P-1)

| Place | Whose day | Where in the code |
|---|---|---|
| Today, Timeline | The browser | `utils/localDate.ts`, `TodayPage.tsx`; the zone is sent by `api/dailyPlanApi.ts` |
| Daily Log, This week's plan, connector | The saved `time_zone`, then the reminder zone, then the server | `GrowthClock.zoneOf`, `TaskWeekPlanService`, `McpSupport:446` |
| Reminders and their links | The saved reminder zone | `ReminderLinkActions.zone`, `ReminderQuiet` |
| Dashboard: overdue, due this week, next up | **The server** | `DashboardService:119` |
| Numbers in the menu | **The server** | `NavService:94` |
| Repeating tasks: when the next one is made | **The server** | `TaskRepeatRuleService:61`, `:117` |
| Reviews and follow-ups that are due | **The server** | `ReviewRhythmService:77`, `FollowUpsDueService:71`, `:111` |
| Build my plan: suggested dates and full weeks | **The server** | `PlanScheduleService:126`, `:134`, `:171` |
| "This step keeps slipping" | **The server** | `VisionStepService:129` |

- `LocalDate.now(clock)`, the server's day, stands on 80 lines in 43 files. Not each of them is wrong: limits for AI use,
  for example, may follow the server.
- Neither `render.yaml` nor `backend/Dockerfile` sets a time zone. The production server is therefore taken to run on
  world time, UTC (**Assumption**, `[TBC]` on the server). In Cambodia the two days differ from midnight until 7 a.m.,
  when a person plans the morning. In New York they differ in the evening: work due today is then already "overdue" on
  the Dashboard.
- The saved zone of the Daily Log is taken from the browser **once** and never shown (`DailyLogPage.tsx:43`;
  `DailyLogService.saveTimeZone` keeps the first value). After a move to another country it stays wrong without a word.
- The reminder zone does the opposite. The card offers "Change to {zone}" as a choice, but **every** switch on the card
  sends the browser's zone as well (`ReminderSettingsCard.tsx:90`). Turning on one reminder during a trip moves all
  reminder times.

### 2.2 When the plan falls behind (P-2)

| Way | Moves a goal with all under it | Moves a dream | Phone, tablet | Keyboard |
|---|---|---|---|---|
| Timeline, **Move dates**, by dragging | Yes, asks "Move all" (V49) | No (`useBarShift.ts:23`) | No (`TimelineView.tsx:153`, `:155`) | No |
| Timeline, Shift + arrow | No: for a step or goal only its end moves (`useBarShift.ts:89`) | No | – | Yes, for one record |
| **Date problems**, forms, drawer | No, one record at a time | Only its own date | Yes | Yes |
| **Catch up**, Today | No, one item at a time | No | Yes | Yes |
| Connector for Claude, `shift_dates` | Yes | **Yes**, with a preview | Any | Any |

- WCAG 2.2 (2.5.7) asks for a way without dragging. Moving a whole branch has none.
- "Move all" saves each record by its own request, one after the other, and puts them back when one fails
  (`useTimelineReschedule.ts`). If the connection fails in the middle, putting back can fail too, silently.
- V103 adds "Move by" for records selected in **one list**. It does not follow the plan from a dream down to its tasks.

### 2.3 The week and the day (P-3)

- V68 gave tasks a **planned week**; steps have one since V66. "This week's plan" on Tasks shows them, and a Monday
  reminder asks to choose them.
- `TodayInMotion.build` reads what is due within a week, blocked, waiting or in progress. It never reads the planned
  week. A task that was planned but not started, and is due later than that, is not on Today.
- Plan my day offers late, due, in progress and coming up (`PlanMyDayDialog.tsx`). It has the same gap.
- "This week's plan" says how many tasks are done. It does not say whether they fit into the hours a week that the person
  has set, although VMS knows both.

### 2.4 Steps with no date (P-4)

- Today says "4 steps have no date" and leads to the page (`UndatedStepsPage.tsx`). There each step has an empty date field and its own
  **Save**. After each save all steps and goals load again (`:56`).
- The page names the goal, not the dream, and not the date of the goal, which is what one needs to choose.
- The Timeline has a second list of undated items. It also holds dreams and goals, and does offer Undo.
- Build my plan can fill empty dates from the order of steps and the date of the goal, with every change shown first
  (V76). That works for a draft only.

### 2.5 Moving one item (P-5)

- Catch up calls the move and goes to the next item at once (`CatchUpDialog.tsx:76`). When the server refuses, the row
  comes back on Today with the reason under it, but behind the window, while the summary says "1 moved". **Done** works
  the same way.
- A task may be moved past the date of its step. The small page behind a reminder email says so (FR-87-14); Today does
  not. Later the step itself cannot be saved with its old date, because its date must not be before its last task
  (`VisionStepService.validateScheduleCascade`), and the person does not know why.
- "Move some", for a day with too much work, offers Tomorrow and Next week only (`DayLoad.tsx`).

### 2.6 A plan in progress (P-6)

- The draft of Build my plan is saved on the server for each dream. The page **Build my plan** looks up the current dream
  only (`BuildMyPlanPage.tsx:53`), and the server has no call that lists drafts. A half-finished plan for another dream
  is seen only by opening that dream's builder.
- V98 keeps unsaved text in the forms. The Dream Coach's start page (`/plan/new`) is not one of them: the dream in one's
  own words, the answers and the finished fields live in the page and are gone after Back or a reload.

### 2.7 Smaller points found on the way

| # | Point | Where |
|---|---|---|
| S-1 | Close the day keeps unsaved text only when the reflection or gratitude was typed. A changed answer to one of the five questions alone is lost | `CloseDayDialog.tsx:96-97` |
| S-2 | Picks in Plan my day are lost when the window is closed by mistake | `PlanMyDayDialog.tsx` |
| S-3 | "Reminders have nowhere to go", with **Choose**, leads to the top of Account, not to Reminders | `TodayPage.tsx`, notice `nowhere` |

### 2.8 Strengths to keep

1. Today is one list with a clear order, a Focus of three, and Undo after a move.
2. Catch up is calm: one item at a time, nothing changes without a press, and Skip is allowed.
3. The Timeline's quick filters, Date problems with one-press corrections, and the question "Move all?".
4. Build my plan shows every suggested date before it is used, and works fully without AI.
5. Reminders: at most one in the morning and one in the evening, and silence after a quiet spell (V87).

## 3. Business Objectives

| ID | Objective | How it is judged |
|---|---|---|
| BO-111-1 | The same work is late, due or done on every page | A test at four times of day in three zones finds no difference |
| BO-111-2 | A plan that fell behind is realistic again in minutes | Target: 5 test persons move a goal by two weeks within 1 minute, one on a phone |
| BO-111-3 | What was chosen for the week is seen each day | Every open item planned for the week is on Today |
| BO-111-4 | Undated work gets a date without typing each one | Target: 10 steps dated within 2 minutes |
| BO-111-5 | VMS says what really happened | No summary counts a refused change |

The targets are targets, not measurements. Today's times are not known `[TBC]`.

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The person's day and time zone on the server and in the browser, including the zone of reminders.
- Moving a dream, goal or step with everything under it.
- Planned week on Today, in Plan my day and in This week's plan.
- Steps with no date, and the undated items of the Timeline.
- Catch up, Move and Move some on Today; keeping the text of Close the day.
- The page Build my plan and the Dream Coach's start page.

**Out of scope**

| Not here | Where |
|---|---|
| Dates and priority inside tables and boards, changes to several selected records | V103 (draft) |
| The order and look of the settings pages, and colours, type sizes and chips | V105 (draft) |
| Follow-ups due as one line on Today | V106 (draft) |
| Next week's focus on Today, next actions that become tasks | V108 (draft) |
| "Start review" from Today, "Due by" and file dates in reports | V110 (draft) |
| Hiding items; Restore; one rule for blocked and late on Dashboard and report; date style and "(s)" | V102.1, V102 |
| New kinds of reminder, and more than one time of day for each | Not planned (V87) |
| Calendars of Google, Apple or Outlook | Section 11 |

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-111-1 | One day for each person (WP1) |
| DL-111-2 | Move the plan (WP2) |
| DL-111-3 | The week on Today (WP3) |
| DL-111-4 | Items with no date (WP4) |
| DL-111-5 | Honest moves on Today (WP5) |
| DL-111-6 | Plans in progress (WP6) |
| DL-111-7 | Tests, CHANGELOG, `docs/API.md`, User Guide, Khmer drafts (`docs/km-review-v111.csv`), `docs/UAT_V111.md` |

DL-111-7 is made when the phases are built. This document changes no other file.

## 5. Assumptions & Constraints

### Assumptions

- The production server runs on UTC `[TBC]`.
- Most people live in one time zone and travel sometimes. A trip of a few days should not move their days unasked.
- When a plan slips, the distances between its steps are mostly still right.

### Constraints

- The stack does not change. No new library.
- **No new table is expected.** `app_users.time_zone` exists. If a change to the database proves necessary, it takes the
  next free Flyway number at the time of merging.
- API version 1 goes on working. Older clients that send a zone or a date keep their answers.
- DESIGN.md: one solid blue button per screen; blue for actions; green, amber and red for state only; targets of 44 px.
- New-code coverage at least 80%.

### Decisions for the product owner

No answer has been given yet. The requirements are written for the recommended options.

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-111-1 | How much to build? | **A.** All, in five building phases, defects first. **B.** Only the defects, P-1 and P-5. **C.** B and Move the plan. | **A**, one phase at a time; **C** if time is short | **Open** |
| D-111-2 | Which time zone decides the day? | **A.** One saved zone for each person, everywhere. When the browser's differs, VMS asks. **B.** Always the browser's; the saved one only for reminders. **C.** As today. | **A**: reminders and repeating tasks work while no browser is open, so B leaves two days | **Open** |
| D-111-3 | Where does planned work show on Today? | **A.** In **Coming up**, first, marked "Planned this week". **B.** In a new group of its own. **C.** Only in Plan my day. | **A**: Today has eight groups already | **Open** |
| D-111-4 | What moves with **Move the plan**? | **A.** Only open work; done and archived items keep their dates. **B.** Finished items too, as `shift_dates` does. | **A**: a finished date is history. The connector keeps its rule until it is changed separately | **Open** |
| D-111-5 | One page for undated work? | **A.** The page also lists dreams and goals, and the Timeline's line leads to it. **B.** The page for steps and the Timeline's list stay apart. | **A**: one place, and dates are given from the top down | **Open** |
| D-111-6 | A task moved past its step's date: what then? | **A.** It is saved, VMS says so and offers **Move the step too**. **B.** The step moves by itself. **C.** It is refused. | **A**: it keeps what V87 allows and changes nothing unasked | **Open** |

## 6. Functional Requirements

### 6.1 WP1 One day for each person

| ID | Requirement |
|---|---|
| FR-111-01 | Each person has one time zone. It decides which day it is on every page, in reminders, for repeating tasks, in the connector and in Build my plan. |
| FR-111-02 | The first zone is taken from the browser at the first sign-in after this change, when none is saved. Where the two saved zones of today differ, the reminder zone is used, because it is the only one the person can see. |
| FR-111-03 | When the browser's zone gives another time than the saved one, Today shows one line: "Your device is on Tokyo time. Your days follow Phnom Penh." with **Use Tokyo time** and **Keep**. After **Keep** it does not ask again for that zone. Nothing changes without a press. |
| FR-111-04 | The time zone stands in the **When** part of the reminder settings, with the present local time beside it, and can be **chosen from a list** with search. Changing it says: "Your days and reminders now follow this time." with Undo. |
| FR-111-05 | Changing any other reminder setting never changes the time zone. |
| FR-111-06 | Each of the 80 places that use the server's day is looked at once. Those about a person's plan, reviews, follow-ups or records use the person's day; those about limits, cleaning up and logs stay. The pull request lists both groups. |
| FR-111-07 | A new day starts everywhere at the person's midnight. Stored answers, such as the Dashboard's cache, never show yesterday's day after it. |
| FR-111-08 | For a coach, a participant's late and due work follows the **participant's** day. |

### 6.2 WP2 Move the plan

| ID | Requirement |
|---|---|
| FR-111-09 | **Move the plan…** is in the menu of a dream, goal or step on the Timeline (chart, table and phone list), in the Tree, and on the page or drawer of that record. It works with mouse, touch and keyboard. |
| FR-111-10 | The window asks **how far**: 1 week, 2 weeks, 4 weeks, a number of days, or **So that the earliest late item is due today**, when something is late. Earlier or later can be chosen. |
| FR-111-11 | Before anything is saved it shows the result: how many goals, steps and tasks move, and for each its old and new date, with the first 10 open and the rest folded. |
| FR-111-12 | Only open items with dates move, each by the same number of days, start dates included (D-111-4). Undated items, done items and archived items are counted in one line. |
| FR-111-13 | When the branch would end after the item above it, the window says so and offers to move that date too. A dream with fixed dates is not moved; the way out is named. |
| FR-111-14 | Milestones, commitments, follow-ups and planned weeks do not move. The window says how many there are and offers a tick box **Clear the planned weeks of these tasks**, off at first. |
| FR-111-15 | The server saves all or nothing in one step. When it is refused, nothing has changed, and the window stays open with the reason and the item's name. |
| FR-111-16 | After it the message says "Moved Learn to teach and 14 items 2 weeks later." with **Undo**, which stays until it is closed or the page changes, as in V100. Undo brings back every old date. An item changed since then is left as it is and named. |
| FR-111-17 | **Move all** after dragging on the Timeline uses the same call and the same Undo. Its question stays. |
| FR-111-18 | When 5 or more items of one dream are late, Catch up offers once at its start: "8 items of this dream are late. Move the rest of its plan?" It opens this window. **Sort one by one** goes on as today. |

### 6.3 WP3 The week on Today

| ID | Requirement |
|---|---|
| FR-111-19 | Open tasks and steps planned for the present week show in **Coming up** on Today, above the others, with the mark "Planned this week" (D-111-3). An item that is in Focus, late, due, in progress, blocked or waiting stays there, once, with the same mark. |
| FR-111-20 | Plan my day offers these items too, after late and due work. |
| FR-111-21 | They do not count as late, as due, or in the hours of the day, unless they are in Focus or due. |
| FR-111-22 | The menu of a row on Today has **Plan for this week** or **Take out of this week**, with Undo. |
| FR-111-23 | This week's plan compares the hours: "About 9 h planned · you have 6 h a week", and how many tasks have no estimate. Without hours a week it shows only the planned hours. |
| FR-111-24 | In a new week, This week's plan names unfinished work: "3 tasks from last week are not done", with **Plan for this week** for one or for all. Nothing is carried over by itself. |

### 6.4 WP4 Items with no date

| ID | Requirement |
|---|---|
| FR-111-25 | The page lists undated dreams, goals and steps, grouped by dream and goal, each group with its own date: "Goal: Save for a house, by 30 Jun 2027" (D-111-5). The Timeline's line and the notice on Today lead to it; one dream can be chosen. |
| FR-111-26 | **Suggest dates** fills the empty fields by the rules of Build my plan: after the step it waits for, spread up to the date of the goal. It works without AI. A goal without a date is asked for first. |
| FR-111-27 | A suggestion is marked "Suggested" and is not saved until **Save dates (8)** is pressed, the one solid button. Each can be changed or cleared before. |
| FR-111-28 | After saving, rows stay in place as "Saved" until the page is left; the list does not load again. A refused date stays in its field with the reason and does not stop the others. The message has **Undo** for all that was saved. |
| FR-111-29 | Dates that were chosen but not saved are kept as in V98 (FR-98-13 to FR-98-16). |

### 6.5 WP5 Honest moves on Today

| ID | Requirement |
|---|---|
| FR-111-30 | Catch up goes to the next item only after the server has saved **Done** or **Move**. When it takes longer than 1 second it says "Saving…". A refusal shows on the item itself, with the reason and **Try again**. |
| FR-111-31 | The summary counts only what was saved. "All sorted" shows only when nothing was skipped or refused; else it says "2 items are still late." |
| FR-111-32 | A task moved past the date of its step is saved, and the message says "Moved to 14 Jan. That is after its step, Find a venue (10 Jan)." with **Move the step too** and **Undo** (D-111-6). This holds on Today, in Catch up and on the Timeline. |
| FR-111-33 | **Move some** offers **Pick a date** beside Tomorrow and Next week, and shows how many hours each choice takes off the day. |
| FR-111-34 | Close the day keeps every changed answer, not only the reflection (S-1). Plan my day keeps its picks for that day until it is saved (S-2). |

### 6.6 WP6 Plans in progress

| ID | Requirement |
|---|---|
| FR-111-35 | Build my plan lists **Plans in progress**: for each draft the dream, the stage, the number of new items and when it was last changed, with **Continue**. The current dream comes first; a dream with a draft that is not the current one is named as such. |
| FR-111-36 | A draft of an archived or hidden dream is not in the list. **Discard** stays inside the builder, with its question. |
| FR-111-37 | The Dream Coach's start page keeps the words, the answers and the fields as V98 does for forms, and offers **Restore what you typed**. |
| FR-111-38 | "Reminders have nowhere to go" on Today opens the Reminders part of Account (S-3). |

### 6.7 Check with people

| ID | Requirement |
|---|---|
| FR-111-39 | Five people, two of whom read Khmer first and two on a phone, move a goal by two weeks, date five steps and find a plan in progress, before and after. The time and the wrong turns are noted, without names or plan content. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-111-01 | Moving a branch of 200 items answers within 2 seconds on the local test database (target). |
| NFR-111-02 | Today and the Dashboard load no slower than before, by more than 10%. |
| NFR-111-03 | A person can move, date and list only their own records and drafts. A test with a second person proves it; the answer is the one for a missing record. |
| NFR-111-04 | WCAG 2.2 AA: everything in WP2 works without dragging and by keyboard; the result is read out once, also for many items; the focus returns to where it was. |
| NFR-111-05 | At 360 and 390 px nothing scrolls sideways, buttons stay in reach, and targets are at least 44 px. |
| NFR-111-06 | All new texts exist in English and as Khmer drafts for review. Khmer lines are not cut, and the smallest Khmer text is 13 px. |
| NFR-111-07 | Private reflections from Close the day and the Daily Log never appear in a reminder, a log or a message of these pages. Kept text stays on the device and goes at sign-out. |
| NFR-111-08 | The time zone is not shown to coaches or on shared pages, and no place is asked of the device: only the name of its zone is read. |
| NFR-111-09 | All of it works with AI off. |

### 7.1 Business rules

| ID | Rule |
|---|---|
| BR-111-1 | The saved time zone decides the day, not the server and not the browser. This changes FR-52-22, where the browser decided for "Done today". |
| BR-111-2 | Dates in the plan are days without a time. Changing the time zone never changes a date in the plan. |
| BR-111-3 | A planned week is a wish for when to work. It never changes a due date, and never makes an item late. |
| BR-111-4 | A step that is late and gets a new date counts as one slip, also when it moved with its branch. Undo takes the slip back. |
| BR-111-5 | VMS never moves a date by itself: not at midnight, not in a new week, not after a change of time zone. |

### 7.2 Data and API

| What | Change |
|---|---|
| Time zone | `app_users.time_zone` becomes the one value. The reminder zone is copied into it once and then follows it, so older clients go on reading it. A call to read and set it, checked against the known zones |
| Move the plan | One new call with item, days and `preview`. The preview answers the list and a mark of the state; saving sends the mark, and is refused when the plan has changed. The rules are shared with the connector's preview |
| Undo of it | A call of its own that compares each date before it puts it back |
| Suggested dates | One new call for saved goals and steps, using the rules of `PlanDateFiller`; one call to save several dates |
| Today | The daily plan's items get a mark `plannedThisWeek`; the week plan gets its hours |
| Drafts | One new call that lists the person's drafts without their content |

If V103 is built first, saving single dates uses its call for changed fields instead of the whole record.

### 7.3 Example

> **Dara in Phnom Penh, Tuesday 5 Jan, 6:30 a.m.** A task was due on Monday.
>
> *Today:* the Today page says "1 day late". On the server it is still Monday, 11:30 p.m., so the Dashboard does not count
> the task as overdue, and the menu shows another number.
>
> *After:* both say late. Eight items of the dream are late, so Catch up offers to move the rest of its plan. Dara
> chooses **So that the earliest late item is due today**, sees 15 old and new dates, and presses **Move**. One line says
> that the goal would end 3 days after the dream; Dara ticks to move that date too. **Undo** stays in reach.

## 8. Acceptance Criteria

| ID | Criterion | Requirements |
|---|---|---|
| AC-111-01 | With the zone Phnom Penh and the server on UTC, at 6 a.m., noon, 6 p.m. and 11 p.m., Today, Dashboard, menu, reminders and Build my plan agree on what is late and due. The same for New York and London. | FR-111-01, 06, 07 |
| AC-111-02 | A person with two different saved zones keeps the reminder zone, and sees it in the settings. A new person gets the browser's. | FR-111-02, 04 |
| AC-111-03 | I open VMS in Tokyo. My days do not change until I press **Use Tokyo time**. After **Keep** I am not asked again. | FR-111-03 |
| AC-111-04 | On a trip I turn the evening reminder on. My time zone stays. | FR-111-05 |
| AC-111-05 | A coach in London sees a task of a person in Cambodia as late when it is late for that person. | FR-111-08 |
| AC-111-06 | On a phone, and by keyboard on a computer, I move a goal with 3 steps and 11 tasks two weeks later, after seeing all new dates. | FR-111-09, 10, 11 |
| AC-111-07 | I move a whole dream. Done, archived and undated items are as before, and are counted in one line. | FR-111-09, 12 |
| AC-111-08 | The goal would end after its dream. I am told, and can move that date too; with fixed dates I am told what to do. | FR-111-13 |
| AC-111-09 | Milestones and planned weeks are as before, unless I tick to clear the weeks. | FR-111-14 |
| AC-111-10 | One item is refused, or the connection fails in the middle: no date has changed. | FR-111-15 |
| AC-111-11 | Undo brings back all old dates. A task I changed in between keeps its new date and is named. | FR-111-16 |
| AC-111-12 | Dragging a goal and **Move all** gives the same dates and the same Undo as the window. | FR-111-17 |
| AC-111-13 | With 8 late items in one dream, Catch up offers to move the plan once; I can go on one by one. | FR-111-18 |
| AC-111-14 | A task planned for this week and due in 3 weeks is on Today and in Plan my day, is not late, and adds no hours. | FR-111-19, 20, 21 |
| AC-111-15 | On Today I take it out of the week and undo it. | FR-111-22 |
| AC-111-16 | This week's plan says 9 h planned and 6 h available. On Monday it names last week's 3 unfinished tasks, and carries over only what I choose. | FR-111-23, 24 |
| AC-111-17 | From Today and from the Timeline I come to the same page, with undated dreams, goals and steps, and can look at one dream. | FR-111-25 |
| AC-111-18 | With AI off I press **Suggest dates**, change one, save 8 with one press, and undo it. No step ends after its goal or before the step it waits for. | FR-111-26, 27, 28 |
| AC-111-19 | One of 8 dates is refused: 7 are saved, and the eighth stays with its reason. I leave the page with a chosen date unsaved, and it is offered again. | FR-111-28, 29 |
| AC-111-20 | In Catch up a move is refused: I see why on that item, and the summary does not count it. | FR-111-30, 31 |
| AC-111-21 | I move a task past its step's date. VMS says so, and one press moves the step too. | FR-111-32 |
| AC-111-22 | From "Move some" I send a task to a date of my choice and see the hours it frees. | FR-111-33 |
| AC-111-23 | I change one answer in Close the day, close it by mistake and open it again: my answer is offered. The same with my picks in Plan my day. | FR-111-34 |
| AC-111-24 | I have drafts for two dreams. Build my plan shows both with stage and date; an archived dream's draft is not there. | FR-111-35, 36 |
| AC-111-25 | I describe a dream on the start page, press Back and return: my words are offered. | FR-111-37 |
| AC-111-26 | "Reminders have nowhere to go" opens the Reminders part. | FR-111-38 |
| AC-111-27 | The notes of the check with five people are in `docs/UAT_V111.md`. | FR-111-39 |
| AC-111-28 | All of the above works in Khmer at 390 px, by keyboard on a computer, in light and dark mode. A second person cannot reach any of it. | NFR-111-03 to NFR-111-08 |
| AC-111-29 | The times of NFR-111-01 and NFR-111-02 are measured and stand in the pull request; every test also runs with AI off. | NFR-111-01, 02, 09 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-111-1 to D-111-6 | – |
| 2 Defects | WP1 and WP5 | Medium: many places on the server, few on the screen |
| 3 Move the plan | WP2 | Large |
| 4 The week | WP3 | Small to medium |
| 5 Undated items | WP4 | Medium |
| 6 Plans in progress | WP6, then the check with people | Small |

### Order with the other documents

1. V102 phases 3 and 4 and V102.1 first: they are approved, and touch the Dashboard, dates and the same lists.
2. V111 phase 2 fits after V102 phase 3, because both decide what "late" means.
3. V103 before V111 phases 3 and 5, if V103 is approved: its calls for one field and its Undo can be used here.
4. V105, V106, V108 and V110 also change Today or Account. Only one of them should be open on a page at a time.

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `GrowthClock.java` (used by all), the services named in 2.1, the reminder services, `ReminderSettingsCard.tsx`, `DailyLogPage.tsx`, `dailyPlanApi.ts`, `CatchUpDialog.tsx`, `useTodayDay.ts`, `DayLoad.tsx`, `CloseDayDialog.tsx`, `PlanMyDayDialog.tsx` |
| 3 | A new service for moving a branch, shared with `McpTimelineTools.java`; `useTimelineReschedule.ts`, `MoveWholeDialog.tsx`, the Timeline's row menus, Tree and record pages |
| 4 | `TodayInMotion.java`, `TaskWeekPlanService.java`, `TodayRow.tsx`, `WeekPlanView.tsx` |
| 5 | `UndatedStepsPage.tsx`, `UndatedBanner.tsx`, `PlanDateFiller.java` |
| 6 | `BuildMyPlanPage.tsx`, `DreamCoachStartPage.tsx`, `AiPlanController.java`, `TodayPage.tsx` |

### Tests to add

- Backend: a moved clock with zones east and west of the server, midnight, the start of a week and of a month, and a
  change to summer time; a test that fails when new plan code reads the server's day; moving a branch (done, archived,
  undated, fixed dates, refused, changed meanwhile, second person, Undo and slips); suggestions; the list of drafts.
- Unit: summaries of Catch up; the marks and counts of planned work; kept text.
- Browser, in a new `e2e/planningInTimeV111.e2e.ts`: WP2 with keyboard and touch, WP4, a refused move in Catch up, two
  drafts, in English and Khmer, at 1,280 and 390 px.

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| Numbers on the Dashboard change after phase 2, and people wonder | The CHANGELOG says why; the first line on Today after a zone question explains it |
| A place that uses the server's day is overlooked | FR-111-06 lists each one; a test guards new code |
| A repeating task is made twice, or left out, on the day of the change | The job already looks for a task with the same rule and date; a test runs it over that day |
| A whole plan is moved by mistake | A look first, one clear message, Undo, all or nothing |
| Moving becomes a way to avoid deciding | The slip still counts (BR-111-4), and "keeps slipping" stays on Today |
| Coming up grows long | It stays folded with its number; planned items come first |
| Suggested dates look like advice | Marked "Suggested", never saved unasked, and the rule is told in one sentence |
| Overlap with V103 to V110, which are drafts too | Section 4 names the borders. Whoever is built second reads this section again |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-111-1 to D-111-6; accepts each phase |
| UAT testers | One in Cambodia, one in another time zone, two on a phone |
| Coach | Checks that late work of participants is right |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V111

| Candidate | Why not now |
|---|---|
| Shorter Account and Appearance pages, language and text size first | In V105 |
| Showing work in Google, Apple or Outlook calendars | Useful, but it sends plan titles outside VMS. It needs a privacy decision of its own |
| Planning hours of the day (time blocks) | Tasks have days, not hours. A larger change of the idea of VMS |
| Dragging dates by touch on the Timeline | V16 left it out on purpose, because it scrolls and moves by mistake. WP2 gives another way |
| Dates that VMS moves by itself when something slips | Against BR-111-5: the person decides |
| A shorter Today, with fewer blocks | V55 and V86 did it, and blocks can be hidden. First see how people use it |
| More kinds of reminder, or a time for each | V87 decided for fewer messages |
| Repeating tasks from any task, not only from Streamline | V45 decided that automation comes last. Worth asking again after use |
| Conversations of the Dream Coach: search and names | Not about time. How often they are read again is not known `[TBC]` |

## 12. Project Sign Off Sheet

Nothing is signed. The decisions are open.

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | *Pending:* D-111-1 to D-111-6 | |
