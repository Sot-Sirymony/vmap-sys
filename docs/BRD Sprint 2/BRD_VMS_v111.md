# Business Requirements Document

> **Document note:** BRD **V111.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to
> V71.0.0 to V102.1.0. Everything in those documents stays in force unless a requirement below changes it. V111 is about
> **your day and your week**: every page agrees which day it is, what was planned for the week reaches the day, and the
> coming days can be seen before they are full. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 111 for implement UX/UI current System".
>
> **How the request was read:** the product owner **named no topic**. This one, "planning in time", was **assigned**, so
> that the documents written at the same time do not say the same things twice.
>
> **Made narrower:** the draft of V112, "dates and time", appeared while this one was being written. It covers moving
> dates, moving a whole plan, Catch up and items without a date. The same findings were made here; they are **left to
> V112**. Section 4 shows the border.
>
> **Checked against** `main` at `656531a8`, by **reading the code only**. The running app was **not** used, nothing was
> measured, and no person was asked. Lines are those of that commit. Every "today" below is what the code does; every
> "after" is what the requirements ask for.
>
> **Document ID:** BRD_VMS_v111 · **Status:** **Built; Khmer review and UAT to do.** Decisions D-111-1 to D-111-5
> **answered: option A for each** (25 Dec 2026); the product owner asked for all phases on 27 Dec 2026 · **Date:** 25 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V111 does |
|---|---|---|
| P-1 | **VMS has more than one "today".** The Today page uses the day of the browser, the Daily Log a saved time zone, reminders another saved one, and the Dashboard, the menu numbers, repeating tasks and Build my plan the clock of the server. For a person far from the server's time zone they disagree for some hours of every day | One time zone for each person, used everywhere |
| P-2 | **The plan for the week does not reach the day.** A task can be planned for this week, but Today and Plan my day look only at its due date. Planned for this week, due in three weeks and not started, it is on neither | Planned work shows on Today |
| P-3 | **The coming days cannot be seen.** The week strip on Today shows only what was done. Tomorrow has a list, but the day after has none, and no day says how full it is. "Move some" sends work to tomorrow without saying that tomorrow is full too | Each coming day shows its work and hours |
| P-4 | **This week's plan can be read, but not made.** Tasks are chosen on another view, by ticking rows. Planned steps can be neither opened nor ticked. Nothing compares the plan with the hours a week, and unfinished work of last week is not mentioned | Choose, compare and carry over on the page itself |
| P-5 | **A plan in progress is hard to find again.** Drafts are kept for each dream, but the page Build my plan shows only the current dream. Text typed on the Dream Coach's start page is lost on leaving | All drafts in one list; typed text is kept |

**P-1 is a defect**, and the reason to read this document first. It can be corrected without waiting for the rest.

### Before and after

| | Today | After |
|---|---|---|
| Rules that decide which day it is | 4: browser, Daily Log zone, reminder zone, server | **1** |
| Changing any reminder switch while travelling | Also moves all reminder times to the new time zone | **Changes only that switch** |
| Task planned for this week, due in 3 weeks, on Today | Not there | **There, marked "Planned this week"** |
| Coming days that can be opened on Today | 1: tomorrow | **Every day left in the week, and tomorrow** |
| Planning a task for this week from This week's plan | Not possible there | **On the page** |
| Compare the week's plan with my hours a week | Not possible | **One line at the top** |
| Drafts shown on Build my plan | None by name; a button for the current dream | **All drafts** |

### Is this the right time?

V102 advised to write no further BRD before phase 2 of V100, V101 and V102 is in use. This one was asked for anyway. V98 to
V101 are now on `main`, except for the round with people in V99; V102 phases 3 and 4 and V102.1 are still to build, and
several drafts wait for decisions. **Recommendation:** correct P-1 soon, and let the rest wait in line (section 9).

## 2. Project Background

### 2.1 Which day is it? (P-1)

| Place | Whose day | Where in the code |
|---|---|---|
| Today, Timeline | The browser | `utils/localDate.ts`, `TodayPage.tsx`; the zone is sent by `api/dailyPlanApi.ts` |
| Daily Log, This week's plan | The saved `time_zone`, then the reminder zone, then the server | `GrowthClock.zoneOf`, `TaskWeekPlanService` |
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
  world time, UTC (**Assumption**, `[TBC]` on the server). In Cambodia the two days then differ from midnight until
  7 a.m., when a person plans the morning. In New York they differ in the evening: work due today is then already
  "overdue" on the Dashboard.
- The saved zone of the Daily Log is taken from the browser **once** and never shown (`DailyLogPage.tsx:43`;
  `DailyLogService.saveTimeZone` keeps the first value). After a move to another country it stays wrong without a word.
- The reminder zone does the opposite. The card offers "Change to {zone}" as a choice, but **every** switch on the card
  sends the browser's zone as well (`ReminderSettingsCard.tsx:90`). Turning on one reminder during a trip moves all
  reminder times.
- V110 corrects "Due by" and file dates in reports, which are wrong in the browser. That is another cause, and stays there.

### 2.2 The week does not reach the day (P-2)

- V68 gave tasks a **planned week**; steps have one since V66. "This week's plan" on Tasks shows them, and a Monday
  reminder asks to choose them.
- `TodayInMotion.build` reads what is due within a week, blocked, waiting or in progress. It never reads the planned
  week. A task that was planned but not started, and is due later than that, is not on Today.
- Plan my day offers late, due, in progress and coming up (`PlanMyDayDialog.tsx`). It has the same gap.
- "This week's top 3" from the weekly review (V81) does reach Today, for three items.

### 2.3 The coming days (P-3)

- The strip "This week" has seven days. A coming day shows "–" and cannot be pressed (`WeekStrip.tsx`). The server sends
  only what was done and whether the day was closed (`TodayInMotion.week`).
- **Tomorrow** opens what is due then (`TomorrowPanel.tsx`), without the hours. No other coming day has a view.
- Today says "About 9 h planned · you have about 4 h a day" and offers **Move some**, to Tomorrow or Next week only
  (`DayLoad.tsx`). Whether those days have room is not said.
- Build my plan has a chart of the hours in each week (V76), but only while a plan is being built.

### 2.4 This week's plan (P-4)

- `WeekPlanView.tsx` lists the tasks by dream and goal, with a tick for done. An empty week says "Select tasks on Tasks
  and choose Plan for this week": change the view, find the tasks among all others, tick them, press, and change back.
- A task cannot be taken out of the week there.
- Planned steps stand in a folded list of plain text, without a link or a tick.
- The page says "Tasks done: 2 of 9". It does not say whether nine tasks fit into the hours a week that the person has
  set, although VMS knows both.
- A new week starts with only what is due in it. What was planned last week and not done is seen only by going back a week.

### 2.5 A plan in progress (P-5)

- The draft of Build my plan is saved on the server for each dream. The page **Build my plan** looks up the current dream
  only (`BuildMyPlanPage.tsx:53`) and does not say whether it has a draft. The server has no call that lists drafts. A
  half-finished plan for another dream is seen only by opening that dream's builder.
- V98 keeps unsaved text in the forms. The Dream Coach's start page (`/plan/new`) is not one of them: the dream in one's
  own words, the answers and the finished fields live in the page and are gone after Back or a reload.

### 2.6 Smaller points found on the way

| # | Point | Where |
|---|---|---|
| S-1 | Close the day keeps unsaved text only when the reflection or gratitude was typed. A changed answer to one of the five questions alone is lost | `CloseDayDialog.tsx:96-97` |
| S-2 | Picks in Plan my day are lost when the window is closed by mistake | `PlanMyDayDialog.tsx` |
| S-3 | "Reminders have nowhere to go", with **Choose**, leads to the top of Account, not to Reminders | `TodayPage.tsx:245` |

### 2.7 Strengths to keep

1. Today is one list with a clear order, a Focus of three, and Undo after a move.
2. Plan my day takes a minute, and never changes an item.
3. The week strip is a calm record: no streak, and no red for an empty day.
4. Build my plan shows every suggested date before it is used, and works fully without AI.
5. Reminders: at most one in the morning and one in the evening, and silence after a quiet spell (V87).

## 3. Business Objectives

| ID | Objective | How it is judged |
|---|---|---|
| BO-111-1 | The same work is late, due or done on every page | A test at four times of day in three zones finds no difference |
| BO-111-2 | What was chosen for the week is seen each day | Every open item planned for the week is on Today |
| BO-111-3 | A person sees a full day before it comes | Target: 4 of 5 test persons name their fullest coming day within 15 seconds |
| BO-111-4 | A week is planned on one page | Target: 5 tasks chosen within 2 minutes, without leaving the page |
| BO-111-5 | A plan that was begun is found again | Every draft is at most 2 presses from the menu |

The targets are targets, not measurements. Today's times are not known `[TBC]`.

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The person's day and time zone, on the server and in the browser, with the zone of reminders.
- Planned work on Today and in Plan my day; the week strip and Move some.
- This week's plan.
- The page Build my plan and the Dream Coach's start page; keeping what was typed or picked on Today.

**Out of scope**

| Not here | Where |
|---|---|
| Moving a dream, goal or step with all under it; Catch up; items without a date; date problems; work of a paused dream; a date that does not fit its step or goal | V112 (draft) |
| Dates and priority inside tables and boards, changes to several selected records | V103 (draft) |
| The order and look of the settings pages, and colours, type sizes and chips | V105 (draft) |
| Follow-ups due as one line on Today | V106 (draft) |
| Next week's focus on Today, next actions that become tasks | V108 (draft) |
| "Start review" from Today, "Due by" and file dates in reports | V110 (draft) |
| The stages of Build my plan, Streamline and AI help | Announced as V113; it had no branch on 25 Dec 2026 |
| Hiding items; one rule for blocked and late on Dashboard and report; date style and "(s)" | V102.1, V102 |

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-111-1 | One day for each person (WP1) |
| DL-111-2 | Planned work and coming days on Today (WP2) |
| DL-111-3 | This week's plan as a place to plan (WP3) |
| DL-111-4 | Plans in progress, and nothing typed is lost (WP4) |
| DL-111-5 | Tests, CHANGELOG, `docs/API.md`, User Guide, Khmer drafts (`docs/km-review-v111.csv`), `docs/UAT_V111.md` |

DL-111-5 is made when the phases are built. This document changes no other file.

## 5. Assumptions & Constraints

### Assumptions

- The production server runs on UTC `[TBC]`.
- Most people live in one time zone and travel sometimes. A trip of a few days should not move their days unasked.
- Many tasks have no estimate. The hours are therefore a hint, and the number without an estimate stands beside them.

### Constraints

- The stack does not change. No new library.
- **No new table is expected.** `app_users.time_zone` and the planned week exist. If a change to the database proves
  necessary, it takes the next free Flyway number at the time of merging.
- API version 1 goes on working. Older clients that send a zone or a date keep their answers.
- DESIGN.md: one solid blue button per screen; blue for actions; green, amber and red for state only; targets of 44 px.
- New-code coverage at least 80%.

### Decisions for the product owner

**The product owner chose option A for every decision on 25 Dec 2026.** Building has not been approved yet. The
requirements in section 6 are written for option A.

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-111-1 | How much to build? | **A.** All, in four building phases, the defect first. **B.** Only the defect, P-1. **C.** P-1 and P-2. | **A**, one phase at a time; **C** if time is short | **A** (recommended; chosen by the product owner) |
| D-111-2 | Which time zone decides the day? | **A.** One saved zone for each person, everywhere. When the browser's differs, VMS asks. **B.** Always the browser's; the saved one only for reminders. **C.** As today. | **A**: reminders and repeating tasks work while no browser is open, so B leaves two days | **A** (recommended; chosen by the product owner) |
| D-111-3 | Where does planned work show on Today? | **A.** In **Coming up**, first, marked "Planned this week". **B.** In a new group of its own. **C.** Only in Plan my day. | **A**: Today has eight groups already | **A** (recommended; chosen by the product owner) |
| D-111-4 | What do the coming days in the strip show? | **A.** The number of items due, and the hours after a press. **B.** Number and hours at once. **C.** As today, nothing. | **A**: seven narrow boxes on a phone have room for one number | **A** (recommended; chosen by the product owner) |
| D-111-5 | Unfinished planned work in a new week? | **A.** VMS names it, and the person chooses what to carry over. **B.** It is carried over by itself. **C.** As today. | **A**: a week plan that fills itself soon says nothing | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

### 6.1 WP1 One day for each person

| ID | Requirement |
|---|---|
| FR-111-01 | Each person has one time zone. It decides which day it is on every page, in reminders, for repeating tasks, in the connector and in Build my plan. |
| FR-111-02 | The first zone is taken from the browser at the first visit after this change, when none is saved. Where the two saved zones of today differ, the reminder zone is used, because it is the only one the person can see. |
| FR-111-03 | When the browser's zone gives another time than the saved one, Today shows one line: "Your device is on Tokyo time. Your days follow Phnom Penh." with **Use Tokyo time** and **Keep**. After **Keep** it does not ask again for that zone. Nothing changes without a press. |
| FR-111-04 | The time zone stands in the **When** part of the reminder settings, with the present local time beside it, and can be **chosen from a list** with search. Changing it says "Your days and reminders now follow this time." with **Undo**. |
| FR-111-05 | Changing any other reminder setting never changes the time zone. |
| FR-111-06 | Each of the 80 places that use the server's day is looked at once. Those about a person's plan, reviews, follow-ups or records use the person's day; those about limits, cleaning up and logs stay. The pull request lists both groups. |
| FR-111-07 | A new day starts everywhere at the person's midnight. Stored answers, such as the Dashboard's cache, never show yesterday's day after it. |
| FR-111-08 | For a coach, a participant's late and due work follows the **participant's** day. |

### 6.2 WP2 The week and the coming days on Today

| ID | Requirement |
|---|---|
| FR-111-09 | Open tasks and steps planned for the present week show in **Coming up** on Today, above the others, with the mark "Planned this week" (D-111-3). An item that is in Focus, late, due, in progress, blocked or waiting stays there, once, with the same mark. |
| FR-111-10 | The folded line of Coming up names them: "5 coming up this week · 3 planned". |
| FR-111-11 | Plan my day offers these items too, after late and due work. |
| FR-111-12 | They do not count as late or as due, nor in the hours of the day, unless they are in Focus or due. |
| FR-111-13 | The menu of a row on Today has **Plan for this week** or **Take out of this week**, with Undo. |
| FR-111-14 | In the week strip, a coming day shows the number of items due (D-111-4). Past days and today stay as they are. |
| FR-111-15 | A press on a coming day opens the panel of today's **Tomorrow**, for that day: what is due, the hours, how many have no estimate, and the hours the person has for a day. Items can be opened and moved there. **Tomorrow** stays as a button. |
| FR-111-16 | A day that is not one of the person's working days says so: "Saturday · not a working day". A day with more hours than the person has says "Full: about 7 h of 4 h", in words, not only in colour. |
| FR-111-17 | **Move some** names for Tomorrow and Next week how full they are, and offers **Pick a day**, which shows the coming 7 days with their hours. |

### 6.3 WP3 This week's plan

| ID | Requirement |
|---|---|
| FR-111-18 | **Add to this week** opens a list of open tasks and steps that are not in the week: late first, then by due date, with search and a choice of dream. Several can be ticked and added at once, with Undo. |
| FR-111-19 | Each row has **Take out of this week** and **Next week**, with Undo. A task that is there only because of its due date has no such choice; its row says "By due date", as today. |
| FR-111-20 | Planned steps are rows like tasks: they open, and show their status. A step without tasks can be ticked; for one with tasks its progress stands there. |
| FR-111-21 | One line at the top compares the hours: "About 9 h planned · you have 6 h a week", and how many items have no estimate. Without hours a week it shows only the planned hours, and a link to set them. A step with open tasks counts by its tasks, as in Build my plan. |
| FR-111-22 | In a new week the page names unfinished work: "3 items from last week are not done", with **Plan for this week** for each or for all (D-111-5). The line goes when it is answered with **Leave them**. |
| FR-111-23 | Next week can be planned in the same way. The Monday reminder leads to this page, as today. |

### 6.4 WP4 Plans in progress, and nothing typed is lost

| ID | Requirement |
|---|---|
| FR-111-24 | Build my plan lists **Plans in progress**: for each draft the dream, the stage, the number of new items and when it was last changed, with **Continue**. The current dream comes first. Without a draft its button says "Open the plan builder", as today. |
| FR-111-25 | A draft of an archived or hidden dream is not in the list. **Discard draft** stays inside the builder, with its question. |
| FR-111-26 | The Dream Coach's start page keeps the words, the answers and the fields as V98 does for forms (FR-98-13 to FR-98-16), and offers **Restore what you typed**. |
| FR-111-27 | Close the day keeps every changed answer, not only the reflection (S-1). Plan my day keeps its picks for that day until they are saved (S-2). |
| FR-111-28 | "Reminders have nowhere to go" on Today opens the Reminders part of Account (S-3). |

### 6.5 Check with people

| ID | Requirement |
|---|---|
| FR-111-29 | Five people, two of whom read Khmer first and two on a phone, name their fullest coming day, plan five tasks for the week and find a plan in progress, before and after. The time and the wrong turns are noted, without names or plan content. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-111-01 | Today, the Dashboard and This week's plan load no slower than before, by more than 10%. |
| NFR-111-02 | A person can read, plan and list only their own records and drafts. A test with a second person proves it; the answer is the one for a missing record. |
| NFR-111-03 | WCAG 2.2 AA: a day of the strip is read as one sentence, "Thursday 7 January: 4 due"; everything works by keyboard; the result of adding several items is read out once; the focus returns to where it was. |
| NFR-111-04 | At 360 and 390 px nothing scrolls sideways, the seven days stay in one row, and targets are at least 44 px high. |
| NFR-111-05 | All new texts exist in English and as Khmer drafts for review. Khmer lines are not cut, and the smallest Khmer text is 13 px. |
| NFR-111-06 | Private reflections from Close the day and the Daily Log never appear in a reminder, a log or a message of these pages. Kept text stays on the device and goes at sign-out. |
| NFR-111-07 | The time zone is not shown to coaches or on shared pages, and no place is asked of the device: only the name of its zone is read. |
| NFR-111-08 | All of it works with AI off. |

### 7.1 Business rules

| ID | Rule |
|---|---|
| BR-111-1 | The saved time zone decides the day, not the server and not the browser. This changes FR-52-22, where the browser decided for "Done today". |
| BR-111-2 | Dates in the plan are days without a time. Changing the time zone never changes a date in the plan. |
| BR-111-3 | A planned week is a wish for when to work. It never changes a due date, and never makes an item late. |
| BR-111-4 | An item that ends before the planned week, or after its step, is not refused. The planned week is not checked against dates, as today. |
| BR-111-5 | VMS never changes a planned week by itself, also not in a new week. |

### 7.2 Data and API

| What | Change |
|---|---|
| Time zone | `app_users.time_zone` becomes the one value. The reminder zone is copied into it once and then follows it, so older clients go on reading it. A call to read and set it, checked against the known zones |
| Today | The items of the daily plan get a mark `plannedThisWeek`; the days of the week get the number due |
| A coming day | The existing daily plan for a date is used, as Tomorrow does today; it gets the hours of that date |
| Week plan | It gets hours, estimates that are missing, step progress and last week's open items. `planTasksWeek` also accepts steps |
| Drafts | One new call that lists the person's drafts without their content |

### 7.3 Example

> **Dara in Phnom Penh, Tuesday 5 Jan, 6:30 a.m.** A task was due on Monday.
>
> *Today:* the Today page says "1 day late". On the server it is still Monday, 11:30 p.m., so the Dashboard does not count
> the task as overdue, and the menu shows another number. The three tasks that Dara chose on Monday for this week are
> not on Today, because they are due at the end of the month.
>
> *After:* all pages say late. Coming up says "5 coming up this week · 3 planned". The strip shows 4 items on Thursday; a
> press says "Full: about 7 h of 4 h". Dara moves one of them to Friday, and picks a planned task for the Focus of today.

## 8. Acceptance Criteria

| ID | Criterion | Requirements |
|---|---|---|
| AC-111-01 | With the zone Phnom Penh and the server on UTC, at 6 a.m., noon, 6 p.m. and 11 p.m., Today, Dashboard, menu, reminders and Build my plan agree on what is late and due. The same for New York and London. | FR-111-01, 06, 07 |
| AC-111-02 | A person with two different saved zones keeps the reminder zone, sees it in the settings, chooses another from the list and undoes it. A new person gets the browser's. | FR-111-02, 04 |
| AC-111-03 | I open VMS in Tokyo. My days do not change until I press **Use Tokyo time**. After **Keep** I am not asked again. | FR-111-03 |
| AC-111-04 | On a trip I turn the evening reminder on. My time zone stays. | FR-111-05 |
| AC-111-05 | A coach in London sees a task of a person in Cambodia as late when it is late for that person. | FR-111-08 |
| AC-111-06 | A task planned for this week and due in 3 weeks is in Coming up and in Plan my day. It is not late and adds no hours. When I start it, it is in In progress, once. | FR-111-09, 10, 11, 12 |
| AC-111-07 | On Today I take it out of the week and undo it. | FR-111-13 |
| AC-111-08 | The strip shows 4 for Thursday. A press lists the 4 items with "Full: about 7 h of 4 h"; I move one to Friday, and Thursday says 3. | FR-111-14, 15, 16 |
| AC-111-09 | Move some tells me that tomorrow is full. I pick a day with room. | FR-111-17 |
| AC-111-10 | On This week's plan I add 5 tasks and a step without leaving the page, and undo it. | FR-111-18 |
| AC-111-11 | I take one out and send one to next week. A task that is there by its due date offers neither. | FR-111-19 |
| AC-111-12 | I open a planned step from the page. I can tick one without tasks, and see the progress of one with tasks. | FR-111-20 |
| AC-111-13 | The page says 9 h planned and 6 h available, and "2 items without an estimate". Without hours a week it offers to set them. | FR-111-21 |
| AC-111-14 | On Monday the page names last week's 3 unfinished items. It carries over only the one I choose. | FR-111-22 |
| AC-111-15 | The Monday reminder opens the page, and I can plan next week too. | FR-111-23 |
| AC-111-16 | I have drafts for two dreams. Build my plan shows both with stage and date; an archived dream's draft is not there. | FR-111-24, 25 |
| AC-111-17 | I describe a dream on the start page, press Back and return: my words are offered. | FR-111-26 |
| AC-111-18 | I change one answer in Close the day, close it by mistake and open it again: my answer is offered. The same with my picks in Plan my day. | FR-111-27 |
| AC-111-19 | "Reminders have nowhere to go" opens the Reminders part. | FR-111-28 |
| AC-111-20 | The notes of the check with five people are in `docs/UAT_V111.md`. | FR-111-29 |
| AC-111-21 | All of the above works in Khmer at 390 px, by keyboard on a computer, and in light and dark mode. A second person cannot reach any of it, and nothing private or about the time zone is on a shared page. | NFR-111-02 to NFR-111-07 |
| AC-111-22 | The loading times before and after stand in the pull request; every test also runs with AI off. | NFR-111-01, 08 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-111-1 to D-111-5: answered, option A | – |
| 2 One day | WP1 | Medium: many places on the server, few on the screen |
| 3 Today | WP2 | Medium |
| 4 This week's plan | WP3 | Medium |
| 5 Plans in progress | WP4, then the check with people | Small |

### Order with the other documents

1. V102 phases 3 and 4 and V102.1 first: they are approved, and touch the Dashboard, dates and the same lists.
2. V111 phase 2 fits after V102 phase 3, because both decide what "late" means. It should come **before V112**, whose
   rules for late work also need the right day.
3. V112, if approved, before V111 phase 3: **Pick a day** can then use its way of moving dates.
4. V105, V106, V108 and V110 also change Today or Account. Only one of them should be open on a page at a time.

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `GrowthClock.java` (used by all), the services named in 2.1, the reminder services, `ReminderSettingsCard.tsx`, `DailyLogPage.tsx`, `dailyPlanApi.ts`, `localDate.ts` |
| 3 | `TodayInMotion.java`, `DailyPlanService.java`, `WeekStrip.tsx`, `TomorrowPanel.tsx`, `DayLoad.tsx`, `TodayRow.tsx`, `PlanMyDayDialog.tsx` |
| 4 | `TaskWeekPlanService.java`, `WeekPlanView.tsx`, `taskApi.ts` |
| 5 | `AiPlanController.java`, `BuildMyPlanPage.tsx`, `DreamCoachStartPage.tsx`, `CloseDayDialog.tsx`, `PlanMyDayDialog.tsx`, `TodayPage.tsx` |

### Tests to add

- Backend: a moved clock with zones east and west of the server, midnight, the start of a week and of a month, and a
  change to summer time; a test that fails when new plan code reads the server's day; planned items in each group of
  Today; hours of a day and a week with and without estimates; last week's open items; the list of drafts; a second
  person.
- Unit: the counts of planned work; the sentence of a day; kept text and picks.
- Browser, in a new `e2e/dayAndWeekV111.e2e.ts`: a browser in another zone, the strip, planning a week and two drafts, in
  English and Khmer, at 1,280 and 390 px.

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| Numbers on the Dashboard change after phase 2, and people wonder | The CHANGELOG and the User Guide say why |
| A place that uses the server's day is overlooked | FR-111-06 lists each one; a test guards new code |
| A repeating task is made twice, or left out, on the day of the change | The job already looks for a task with the same rule and date; a test runs it over that day |
| Coming up grows long | It stays folded with its numbers; planned items come first |
| The hours look exact, but many tasks have no estimate | "About", and the number without an estimate, always stand beside them |
| A full day reads as a reproach | Calm words, no red, and no message by itself |
| Overlap with the drafts V103 to V113 | Section 4 names the borders. Whoever is built second reads it again |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answered D-111-1 to D-111-5; approves building and accepts each phase |
| UAT testers | One in Cambodia, one in another time zone, two on a phone |
| Coach | Checks that late work of participants is right |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V111

| Candidate | Why not now |
|---|---|
| Moving a whole goal or dream without a mouse; Catch up counting refused moves; suggested dates for undated steps | Found here too, and left to V112, which covers them in full |
| Shorter Account and Appearance pages | In V105 |
| Showing work in Google, Apple or Outlook calendars | Useful, but it sends plan titles outside VMS. It needs a privacy decision of its own |
| Planning hours of the day (time blocks) | Tasks have days, not hours. A larger change of the idea of VMS |
| Dragging tasks from day to day in the strip | Needs a mouse, and the boxes are narrow on a phone. The panel does the same |
| A shorter Today, with fewer blocks | V55 and V86 did it, and blocks can be hidden. First see how people use it |
| More kinds of reminder, or a time for each | V87 decided for fewer messages |
| Repeating tasks from any task, not only from Streamline | V45 decided that automation comes last. Worth asking again after use |
| Conversations of the Dream Coach: search and names | Not about time. How often they are read again is not known `[TBC]` |

## 12. Project Sign Off Sheet

The decisions are answered. All phases are built; the Khmer review, the UAT and the check with five people (FR-111-29) are to do.

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-111-1 to D-111-5: option A; building not approved | 25 Dec 2026 |
| | Product owner | All phases to be built | 27 Dec 2026 |
