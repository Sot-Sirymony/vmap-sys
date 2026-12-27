# Business Requirements Document

> **Document note:** BRD **V112.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to
> V71.0.0 to V102.1.0. Everything in those documents stays in force unless a requirement below changes it. V112 is about
> **dates and time**: a date that is changed is really changed, late work is sorted in a few presses, and a plan can be
> moved as a whole on any device. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request: "Write new BRD 112 for implement UX/UI current System save to directory docs/
> BRD Sprint2/", with V113 and V114 as two more documents written at the same time.
>
> **How the request was read:** the request names no topic. The coordinating assistant chose the topic "dates and time",
> so that this document does not repeat the other open drafts. The product owner has not chosen or confirmed it.
> Section 11 lists what was considered and left out.
>
> **Checked against** `main` at `656531a8`, by **using the running app** in a browser (Chromium) on 25 Dec 2026 with an
> example plan (2 dreams, 5 goals, 7 steps, 12 tasks; 12 items late), at 1,280 × 800 px, 390 × 844 px (phone) and
> 820 × 1,180 px (tablet), and by reading the code. In section 2, **M** means seen or measured in the app, **C** means
> found in the code alone. Reminders were not sent, only read in the code. Nothing is built yet.
>
> **Other documents:** V105 and V108 are on `main` as documents. V103, V104, V106, V107, V109 to V111 and V113 to V116 are
> open drafts (25 Dec 2026). V113 (building a plan, Streamline, AI help) and V114 (sign-in, language, Claude) are
> written together with this one. V111 (your day and your week) and V115 (the plan as one map) leave dates to V112.
> V112 needs none of them; see section 9.
>
> **Document ID:** BRD_VMS_v112 · **Status:** Only FR-112-01 to FR-112-03 (Catch up), FR-112-05 and FR-112-06 (Undo and typed dates) and the year check of FR-112-07 are built. Decisions
> D-112-1 to D-112-5 are **answered: option A for each** (25 Dec 2026); building is not approved · **Date:** 25 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V112 does |
|---|---|---|
| P-1 | **Catch up says "moved" when nothing moved.** It counts an item as moved, or done, before the server has answered. If the server refuses, for example because a task of the step is due later, the summary still says "1 moved" | The summary tells what was really saved, and a refusal offers a way on |
| P-2 | **Undo after "Move all" can stop halfway.** A goal with 2 steps and 4 tasks was moved 14 days on the Timeline. Undo put back 5 of the 7 records; the goal and one step stayed moved, with only "Could not undo the change." The start dates of the goal and its steps had not moved at all | A move and its Undo are complete, start dates included |
| P-3 | **A date typed with the keyboard is saved wrong.** Typing Feb 15, 2027 as the due date of a task sent 5 changes and saved **Feb 27, 2027** | One change, with the date that was typed |
| P-4 | **After a pause, sorting late work takes one decision for each item.** Several items of one goal cannot be moved together in Catch up. A whole dream cannot be moved anywhere, and on a phone or tablet the Timeline has no "Move dates" at all | One window "Move dates", on every device, for an item, a goal or a whole dream, with a preview and one Undo |
| P-5 | **Setting missing dates and mending date problems is work without help.** The page "Steps with no date" does not show the date of the goal, suggests nothing and has no Undo. A step that starts before its goal is not found | One page for all items without a date, with suggested dates; more problems found, each with a fix that works |
| P-6 | **A paused dream goes on being late.** Its steps and tasks stay on Today and in the reminders | Work under a paused dream rests (D-112-4) |

**P-1 to P-3 are defects.** They store or show wrong dates in functions that people use now. They are proposed as the
first phase, alone if the product owner wants no more.

### Before and after

| | Today | After |
|---|---|---|
| Undo after "Move all" in the example | 5 of 7 records back | **7 of 7** |
| Changes sent, and date saved, when Feb 15 is typed | 5 changes, Feb 27 | **1 change, Feb 15** |
| Catch up after a refused move | "1 moved" | **"0 moved, 1 not changed", with the reason** |
| Dates moved by "Move all" on a goal with a start date | Target date, steps' target dates, tasks | **All of them, start dates too** |
| Decisions in Catch up for 12 late items in 4 goals | 12 | **4, or 12 for those who want it** |
| Moving a whole dream by two weeks | Not possible in the app | **One window, one Undo** |
| Moving a goal with its steps on a phone | Not possible | **The same window** |
| Items found by "no date" on one page | Steps only | **Dreams, goals and steps** |

"After" is what the requirements ask for. It was not tried.

**About further documents:** V102 advised not to write a V103 before the approved versions are in use. That advice still
holds. This document was asked for all the same, so section 9 puts everything except the three defects behind what is
already approved.

## 2. Project Background

### 2.1 How dates work today

| Item | Start | End | Rules on the server |
|---|---|---|---|
| Dream | Optional | Optional | Not before its latest goal, unless its schedule is fixed |
| Goal | Optional | Optional | Not before its latest step, unless its schedule is fixed |
| Step | Optional | Needed in the form; older steps and imports may have none | Not before its latest task. No exception |
| Task | Optional | Needed | None towards its step |

So a child may be moved past its parent (the Timeline then shows it as overrun), but a parent may not be moved before its
child. A step that is late, with a task due next week, cannot be moved to tomorrow.

### 2.2 Dates that do not keep their word

| # | Finding | Seen | Where |
|---|---|---|---|
| A-1 | In Catch up, **Move** and **Done** start the change and go to the next item at once. The outcome is counted without waiting. A refusal goes to the row on Today, behind the window. In the test the step stayed on Dec 19 and the summary said "1 moved". **Do today** and **Archive** do wait | M | `CatchUpDialog.tsx` (`move`, Done); `useTodayDay.ts` (`move`, `complete`) |
| A-2 | "Move all" sends for goals and steps the old start date with the new target date. Moved later, the bar becomes longer (goal in the test: Nov 25 to Jan 24 became Nov 25 to Feb 7). The same happens with "Move only". Moved earlier than its start, the server refuses with "The start date must be on or before the target date." Tasks are moved correctly. Goals and steps got their start date in V72.1, after this function was built in V49 | M | `useTimelineReschedule.ts` (`shiftUpdates`) |
| A-3 | The date fields of the record window save on every change of the field. After each save the field starts again, so the next digit goes to the wrong place. Typed at three speeds (60, 200 and 700 ms for each key), Feb 15, 2027 was saved as Feb 7 or Feb 27. Choosing a day in the calendar works | M; the calendar C | `RecordDetail.tsx` (`dateInput`) |
| A-4 | "Move all" is one call for each record, sent by the browser: 7 calls in the test. If the page is closed halfway, a part has moved | M; closing C | `useTimelineReschedule.ts` |
| A-5 | Undo sends the old dates one by one, tasks first. If a task was already due after its step, which is allowed, the step cannot go back before it, and Undo stops there. The same way back is used when "Move all" itself is refused, and there errors are ignored, although the message says "Nothing was changed." | M; the second part C | `useTimelineReschedule.ts` |
| A-6 | The Timeline says "Shift + ← → moves a focused bar a day". For goals and steps the keys change only the end date; moving them whole works only with a mouse | C | `useBarShift.ts` |
| A-7 | A suggested date for a slipping step is saved with "New date saved." and without Undo | C | `SlippingStepsCard.tsx` |

### 2.3 Late work after a pause

- Catch up opens with 5 late items, or after 3 quiet days with one late item. It shows one item at a time, oldest first,
  with five choices (M: "1 of 12"). Nothing says that the next items belong to the same step or goal.
- When more than 5 items are late and the Catch up line is hidden, Today says "Lots of late items? Move the ones that can
  wait." with the link **Move dates**. The link opens the whole Timeline, not the late items and not the function "Move
  dates".
- "Move dates" of the Timeline is for a mouse: the button is missing on the phone and on the tablet (M). There a person
  opens each record and changes its date, or goes through Date problems, again one item at a time.
- "Move dates" moves steps and goals with what is under them, but not a dream (C).
- The server already has a function that moves a whole branch, start dates included. Only the connector for Claude uses it
  (`shift_dates`, `McpTimelineTools.java`). A person who works without Claude cannot reach it.

### 2.4 Missing dates and date problems

| # | Finding | Seen | Where |
|---|---|---|---|
| B-1 | "Steps with no date" shows the step and the name of its goal, but not the goal's date or the steps before and after it. The field is empty, with no suggestion. A date 55 days after the end of the goal was saved without a word | M | `UndatedStepsPage.tsx` |
| B-2 | It has no Undo and no word after saving: the line just goes away. An error stands at the top of the page, not at its step | M; the error C | same |
| B-3 | The step's name is not a link, so a person who does not remember the step must look for it elsewhere | M | same |
| B-4 | Finished steps without a date are listed and counted on Today too, though a date no longer helps | M | same; `VisionStepRepository` (count) |
| B-5 | Dreams and goals without a date are listed only on the Timeline. There on a phone they are links without a date field | M | `UndatedBanner.tsx`, `TimelineAlternateViews.tsx` |
| B-6 | Date problems looks only at end dates. A step that starts before its goal starts is not found (in the test: 55 days before). Nor is a step that starts before the step it waits for has ended | M; the second part C | `dateProblems.ts` |
| B-7 | For a late item the only fix is an empty date field. "Tomorrow" and "Next Monday", known from Today, are missing | M | `DateProblemsPanel.tsx` |
| B-8 | When the server refuses a fix, its reason is shown, but no button follows. The reason names no task, only its date, and writes it as "2026-12-29" | M on Today, C here | `DateProblemsPanel.tsx`, `VisionStepService.java` |
| B-9 | A task that ends after its late step is offered **Move to Sat, Dec 19** on Dec 25: a day in the past. The fix would end one problem and make the task late | M | `dateProblems.ts` |

### 2.5 Paused dreams and reminders

- A dream can be Paused. Today, the late count and the reminders look at the status of the step or task itself, not of the
  dream. In the test a dream was paused: its late step and task stayed on Today and in the late list of the Dashboard, and
  Today did not say that the dream is paused (M; reminders C). A person who pauses a dream for three months goes on
  reading that its work is late.
- A reminder offers **Done**, **Move to tomorrow** and **Open**. For something that will not happen this week, "tomorrow"
  brings the same line back the next morning.

### Strengths (keep)

- Late work is described calmly: "3 days late", never "Failed". Catch up changes nothing without a press.
- Date problems explains each problem in one sentence with its number of days.
- Before "Move all" a question says how many steps and tasks go along, and that nothing moves if one cannot.
- Moves on the Timeline and on Today offer an Undo.
- The Timeline has a table view and a phone list with Late, This week, Next week and Later.
- Reminder links change nothing until a button is pressed (V87).

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-112-1 | A date shown is the date saved | In tests, no message says "moved", "done" or "saved" after a refused change |
| BO-112-2 | Late work is sorted fast | 4 of 5 people sort an example with 12 late items of 3 goals in under 2 minutes; today's time is measured first |
| BO-112-3 | A plan can be moved whole, on any device | Moving a dream with 30 steps and tasks takes one window and one Undo, also at 390 px |
| BO-112-4 | No item without a date by accident | After opening the page once, 4 of 5 people have given a date to every item of the example or said "not now" |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Moving dates of dreams, goals, steps and tasks on the Timeline, on Today, in Catch up and in the record window.
- Late work, date problems and items without a date.
- Work under a paused dream on Today, in the late counts, on the Timeline and in reminders.
- The choice of a day in a reminder.

**Out of scope**

- Dates in the lists, for one or several rows (open draft V103). Both should use the same server call (FR-112-08).
- Which day "today" is and whose time zone counts, and planning the week and the hours of a day (open draft V111).
- Moving an item to another parent (open draft V115). It changes no date; the window of V112 can be offered after it.
- Follow-ups for messages and helpers (open draft V106).
- Dates while a plan is being built, and "Suggest dates" (V113).
- The place and look of the reminder settings (V105); new kinds of reminders.
- Times of day, calendar files, and repeating tasks.
- The rules of section 2.1. V112 explains them and offers a way through; it does not loosen them.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-112-1 | The defects A-1, A-2, A-3, A-5, A-6 and A-7 repaired |
| DL-112-2 | One server call that shows and saves a move of a whole branch |
| DL-112-3 | The window "Move dates" on Today, Timeline and record pages, on all devices |
| DL-112-4 | Catch up in groups |
| DL-112-5 | The page "Items with no date", and more complete Date problems |
| DL-112-6 | Rest for paused dreams; "Next Monday" in reminders |
| DL-112-7 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v112.csv`), `docs/UAT_V112.md` |

## 5. Assumptions & Constraints

### Assumptions

- People come back after a pause of days or weeks, and then most of their dates are wrong by about the same number of
  days.
- How many steps have no date, and how many dreams are paused, is not known. Both can be counted before phase 4.

### Constraints

- The stack does not change. No new library.
- No migration is expected. If Undo of a large move must survive closing the page, V103's idea of an Undo on the server is
  used, not a second one.
- Existing calls of the API go on working (API version 1).
- Dates are days without a time. "Today" is the day that Today and the Timeline use now; V111 proposes one rule for it.
- New-code coverage at least 80%. Files stay under 800 lines.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-112-1 | How much of this to build? | **A.** All, in three building phases, with the defects first. **B.** Only the defects (phase 2). | **A**, with phase 2 at once and the rest after what is already approved | **A** (recommended; chosen by the product owner) |
| D-112-2 | How does Catch up treat many late items? | **A.** In groups by goal: "4 late items of this goal" with **Move them together** and **One by one**. **B.** One by one, as today. | **A**: most plans slip as a whole; B stays one press away | **A** (recommended; chosen by the product owner) |
| D-112-3 | What if a date does not fit what is above or below it? | **A.** VMS names the items in the way and offers to move them too. **B.** VMS only explains, as today, with names in place of dates. | **A**: the person has one decision, not a search | **A** (recommended; chosen by the product owner) |
| D-112-4 | Is work under a paused dream late? | **A.** No. It rests: not on Today, not late, not in reminders. It stays visible on the Timeline as "Paused". When the dream becomes active again, VMS offers to move its dates. **B.** Yes, as today. | **A**: pausing is a decision, and a daily reproach works against it | **A** (recommended; chosen by the product owner) |
| D-112-5 | Does VMS suggest dates for items without one? | **A.** Yes, by simple rules, shown as a suggestion that the person accepts. No AI. **B.** Empty fields, as today, with the goal's date beside them. | **A**; nothing is saved without a press | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

### 6.1 WP1 Dates that keep their word

| ID | Requirement |
|---|---|
| FR-112-01 | Catch up goes to the next item only when the change is saved. While it waits, the buttons are off and the state says "Saving...". |
| FR-112-02 | If a change is refused, the item stays, with the reason and the ways on of FR-112-11. **Skip** is always possible. |
| FR-112-03 | The summary of Catch up counts only what was saved, and says "{n} not changed" for the rest. The Undo of the last change can be reached while the window is open. |
| FR-112-04 | Moving a goal or step whole moves its start date and its target date by the same number of days, with what is under it or alone. An empty date stays empty. The bar keeps its length. Shift + ← → on a focused goal or step does the same as dragging it. Changing only the end stays possible by dragging the end of the bar, or in the record window. |
| FR-112-05 | Undo after a move brings back all its dates, also when a task was due after its step before the move. The same holds when a move is refused halfway. If something cannot be put back, VMS names it with its present date and never says "Nothing was changed". |
| FR-112-06 | In the record window a date is saved when the field is left, when Enter is pressed, or when a day is chosen in the calendar of the browser, never while it is being typed. Escape brings back the old date. |
| FR-112-07 | A year before 2000 or after 2100 is not sent. The field says "Check the year." After a date is saved in the record window or for a slipping step, an Undo is offered for 10 seconds, as on the Timeline. |

### 6.2 WP2 One window to move dates

| ID | Requirement |
|---|---|
| FR-112-08 | One server call works out and saves a move: an item, with or without what is under it, by a number of days or to a day. It first answers with a preview: each item with its old and new dates, what is left out and why. Saving is complete or not at all, in one transaction. The connector for Claude uses the same rules. |
| FR-112-09 | The window **Move dates** asks in this order: **What** (only this, or this and everything under it), **How far** (Tomorrow, Next Monday, 1 week later, 2 weeks later, Pick a date) and shows the result in one sentence: "1 goal, 4 steps and 9 tasks move 14 days later. The last day becomes Mar 14, 2027." **Show all dates** opens the list. |
| FR-112-10 | Finished items keep their dates. Late items are moved with the others. A tick **Only what is late** limits the move to late items. |
| FR-112-11 | When a new date does not fit, the window names the item in the way with its date and offers up to three ways, each one press: **Move it too**, **Extend {parent} to {date}**, **Choose another date**. A parent with a fixed schedule is never changed; the window says so. |
| FR-112-12 | The window opens from: the menu of a row on Today ("Move to…"), Catch up, Date problems, the record window and page of a dream, goal, step or task, and the menu of a row on the Timeline. The quick choices "Move to tomorrow" and "Move to next week" on Today stay. |
| FR-112-13 | It works on a phone, on a tablet and with the keyboard. On a phone it fills the screen. This gives touch screens what "Move dates" on the Timeline gives a mouse. Dragging stays as it is. |
| FR-112-14 | A whole dream can be moved. Its commitment start date (the 30 days) does not move; the window says so when there is one. |
| FR-112-15 | One Undo for 10 seconds brings back every date of the move. It never overwrites a date that was changed after it. |
| FR-112-16 | The line on Today "Lots of late items?" opens this window or Catch up with the late items, not the Timeline. |

### 6.3 WP3 Catch up in groups (D-112-2)

| ID | Requirement |
|---|---|
| FR-112-17 | Catch up starts with an overview: "12 late items in 3 goals", one line for each goal with its number of late items and the oldest one. |
| FR-112-18 | For each goal: **Move them together**, **One by one**, **Skip**. A goal with one late item goes straight to that item. |
| FR-112-19 | **Move them together** uses the window of WP2 with "Only what is late" ticked. |
| FR-112-20 | **One by one** is today's Catch up with all its choices, for the items of that goal, oldest first. |
| FR-112-21 | The person can close at any time; what was sorted stays sorted, and the overview shows what is left. |

### 6.4 WP4 No date, and date problems (D-112-3, D-112-5)

| ID | Requirement |
|---|---|
| FR-112-22 | "Steps with no date" becomes **Items with no date**: active dreams, goals and steps, grouped by dream and goal, with the end date of the parent. Finished items are not listed or counted. The old address goes on working. |
| FR-112-23 | Each line has a suggested date in the field, marked "Suggested", and its reason: "between Step 2 (Mar 1) and the end of the goal (Mar 31)". Rules, first that fits: the last task under it; the middle between the item before it and the next date; the end of its parent. If nothing is known, the field is empty. |
| FR-112-24 | **Save** saves one line; **Save all {n}** saves all lines with a date, complete or not at all. Both offer Undo. A suggestion is never saved without a press. |
| FR-112-25 | The title opens the record. An error stands at its line. **Not now** takes an item off the page for 30 days on this device. |
| FR-112-26 | Date problems also finds: a start before the start of the parent, and a step that starts before the step it starts after has ended. |
| FR-112-27 | For a late item, Date problems offers **Tomorrow**, **Next Monday** and **Other date…** (the window of WP2). |
| FR-112-28 | A fix is offered only when the rules allow it, and never with a day in the past. If a fix would cause a new problem, its button says so: "Extend the goal to Mar 14 (2 days after its dream)". |
| FR-112-29 | On a phone, items without a date can be given one in the Timeline list, and Date problems has the same fixes as on a computer. |

### 6.5 WP5 Rest, and reminders (D-112-4)

| ID | Requirement |
|---|---|
| FR-112-30 | Steps and tasks under a paused dream are not on Today, not in Catch up, not counted as late and not in reminders. One quiet line on Today says "1 dream is paused" with a link, at most once a week. |
| FR-112-31 | On the Timeline the bars of a paused dream are muted with the word "Paused", without red. The late counts of the Dashboard and the Management report follow the same rule. |
| FR-112-32 | Pausing a dream asks for no date. An optional field **Look at it again on** puts a line on Today on that day. *(If this needs a column, it goes to a later version.)* |
| FR-112-33 | When a paused dream becomes active, VMS offers once: "This dream was paused for 41 days. Move its open dates 41 days later?" with **Show the dates** (WP2) and **Keep them**. |
| FR-112-34 | The small page behind **Move to tomorrow** in a reminder also offers **Next Monday**. The link, its 48 hours and its Undo follow V87. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-112-01 | A move of a dream with 200 items is worked out in at most 1 second and saved in at most 2 seconds on the server. |
| NFR-112-02 | A person can preview and move only their own items. A test checks it with two people. |
| NFR-112-03 | WCAG 2.2 AA: every date field has a name and an error in words; the result sentence is read out; targets are at least 44 px high on touch screens. |
| NFR-112-04 | Light and dark mode and the interface styles follow DESIGN.md: one solid button for each window, red only for late. |
| NFR-112-05 | Dates are shown in the person's language, never as 2027-03-14, also in reasons from the server. |
| NFR-112-06 | Nothing in V112 calls an AI service. |
| NFR-112-07 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-112-1 | VMS never says that a date changed before it is saved. |
| BR-112-2 | Moving something whole keeps every distance between its dates. |
| BR-112-3 | A move is complete or it does not happen. |
| BR-112-4 | VMS suggests dates; only a person sets them. |
| BR-112-5 | A fixed schedule is never changed by a move of something under it. |
| BR-112-6 | The number of delays of a step counts one move of a late step as one delay, also when it moves with its goal. Undo takes it back. |

### Data and API

| Item | Change |
|---|---|
| Database | None expected. FR-112-32 is left out if it needs a column |
| Server, new calls | A preview and a save for a move, and a save of several dates at once. Names are fixed in the build. The rules move out of `McpTimelineTools` into a service that both use |
| Server, changed | The late rule asks whether the dream is paused (Today, counts, reminders, reports); the count of steps without a date leaves out finished ones |
| Server, unchanged | `PUT` of dreams, goals, steps and tasks, with the rules of section 2.1 |
| Browser | The window "Move dates", Catch up, "Items with no date", Date problems, date field of the record window |
| Baselines | `openapi.json` and the contract snapshot are made again |

### Example: moving a goal

> **Move "Prepare one concept note"**
> What: (•) This goal and everything under it  ( ) Only this goal
> How far: [Tomorrow] [Next Monday] [1 week later] **[2 weeks later]** [Pick a date]
>
> 1 goal, 2 steps and 5 tasks move 14 days later. The last day becomes Mar 14, 2027.
> This is 2 days after the end of its dream. **[Extend the dream to Mar 14]** [Choose another date]
> Show all dates
>
> [Cancel] **[Move 8 items]**

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-112-01 | In Catch up I move a late step to tomorrow while one of its tasks is due next week. I read why it cannot move, and the summary does not say "1 moved". | FR-112-01 to 03 |
| AC-112-02 | I move a goal with a start date 14 days later on the Timeline. Start and target both change by 14 days, and the bar is as long as before. With "Move only" and with the keyboard too. | FR-112-04 |
| AC-112-03 | I type a date with the year 2027 in the record window. The server gets one change, with 2027. Escape brings back the old date, and the year 0202 is refused in words. | FR-112-06, 07 |
| AC-112-04 | I accept a new date for a slipping step and press Undo: the old date is back. | FR-112-07 |
| AC-112-05 | I move a whole dream two weeks later, read the sentence with the numbers first, and press Undo once: every date is as before. | FR-112-08, 09, 14, 15 |
| AC-112-06 | A finished task keeps its date in a move. With "Only what is late" the other items keep theirs. | FR-112-10 |
| AC-112-07 | A move that goes past the dream offers to extend it, or another date. A goal with a fixed schedule is not changed. | FR-112-11 |
| AC-112-08 | On a phone and on a tablet I move a goal with its steps from Today, from its page and from the Timeline list; also with the keyboard on a computer. | FR-112-12, 13 |
| AC-112-09 | If one item of a move cannot be saved, no date has changed. The same move asked through Claude gives the same dates. | FR-112-08 |
| AC-112-10 | With 12 late items of 3 goals, Catch up shows 3 lines. I move one goal together, sort one item by item, skip one, close and find the skipped one again. | FR-112-17 to 21 |
| AC-112-11 | "Lots of late items?" on Today leads me to the late items. | FR-112-16 |
| AC-112-12 | "Items with no date" lists my dreams, goals and steps without a date, no finished ones, each with a suggested date and its reason. | FR-112-22, 23 |
| AC-112-13 | I save all suggested dates, press Undo, and save one alone. An error stands at its own line. "Not now" hides one item. | FR-112-24, 25 |
| AC-112-14 | A step that starts before its goal, and one that starts before the step it waits for has ended, are in Date problems. Each button does what it says, on a phone too. | FR-112-26 to 29 |
| AC-112-15 | I pause a dream with late steps: Today, the Dashboard and the next reminder no longer call them late. The Timeline says "Paused". | FR-112-30, 31 |
| AC-112-16 | I make the dream active again and VMS offers to move its dates by the length of the pause. | FR-112-32, 33 |
| AC-112-17 | From a reminder I move a task to next Monday, and Undo works. | FR-112-34 |
| AC-112-18 | I move a goal in which one task is due after its step, and press Undo: all dates are as before. | FR-112-05 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-112-1 to D-112-5: answered, option A | – |
| 2 Dates that keep their word | WP1 | Small, browser only |
| 3 Move together | WP2 and WP3 | Medium, with a server call |
| 4 Nothing without a date | WP4 and WP5 | Medium; the late rule touches Today, Dashboard, reports and reminders |

### Place in the order

| Order | Build | Why |
|---|---|---|
| 1 | What is approved and not yet finished in V97 to V102 | Already decided; some of it is being built |
| 2 | **V112 phase 2** | Three defects in functions that people use now. It needs no other version and could also go first |
| 3 | A round of use with real people | V102 asked for it, and it tells whether P-4 and P-5 matter |
| 4 | V112 phases 3 and 4, together with V103 if that is approved | Both need the same server call to move dates |

If V103 is approved, its WP for dates in lists and V112 phase 3 should share FR-112-08. Whichever is built first makes the
call. The paused rule (FR-112-30, 31) must use the one set of rules of V102 phase 3 for late and off track.

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `CatchUpDialog.tsx`, `useTodayDay.ts`, `useTimelineReschedule.ts`, `useBarShift.ts`, `RecordDetail.tsx`, `SlippingStepsCard.tsx` |
| 3, server | A new service for moving dates, taken from `McpTimelineTools.java`; its controller; `VisionStepService.java` (number of delays) |
| 3, browser | A new window; `TodayRow.tsx`, `TodayPage.tsx`, `CatchUpDialog.tsx`, `VisionMapTimeline.tsx` and `timeline/*`, `RecordDetail.tsx` |
| 4, server | `DailyPlanService.java`, `MorningReminder.java`, `VisionStepRepository.java`, the late rule of the Dashboard and reports, `ReminderLinkActions.java` |
| 4, browser | `UndatedStepsPage.tsx`, `dateProblems.ts`, `DateProblemsPanel.tsx`, `UndatedBanner.tsx`, `TimelineAlternateViews.tsx`, `ReminderLinkPage.tsx` |

### Tests to add

- Backend: a move on each level; fixed schedules; finished and archived items; everything or nothing on an error; two
  people; the same result through the connector; the number of delays after Undo; paused dreams on Today, in counts and in
  reminders.
- Unit: Catch up with a refused move and a refused Done; start dates in "Move all"; Undo with a task due after its step;
  a date typed digit by digit; each rule of FR-112-23 and FR-112-26.
- Browser: Catch up with 12 late items, the window at 1,280 px and 390 px and by keyboard, "Items with no date", Date
  problems on a phone.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| ID | Risk | Mitigation |
|---|---|---|
| R-1 | A large move changes many dates by mistake | The sentence with numbers before saving; one Undo; finished items stay |
| R-2 | Moving everything later becomes a habit | The number of delays still counts; steps that keep slipping are still named on Today |
| R-3 | People take a suggested date as a promise | It is marked "Suggested" and has its reason; nothing is saved alone |
| R-4 | A paused dream is forgotten | One line on Today at most once a week |
| R-5 | The late rule differs between pages | One rule on the server, one test with the same plan on all pages |
| R-6 | V103 and V112 build two ways to move dates | Section 9: one call, made by the first |
| R-7 | Undo overwrites a newer change | FR-112-15: a date changed since then is left, and VMS says so |

## 11. Project Team

### Stakeholders

| Role | Part in V112 |
|---|---|
| Product owner | Answered D-112-1 to D-112-5; approves building and accepts each phase |
| UAT testers | One person who was away for two weeks; one who uses a phone; one with a large plan |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V112

| Candidate | Why not now |
|---|---|
| Moving everything after a step by itself when that step slips | It changes dates nobody looked at; the offer "Move it too" keeps the person in charge |
| Dates in lists and boards | Open draft V103 |
| Follow-up dates of messages | Open draft V106 |
| Suggesting dates with AI | V113 looks at AI help; simple rules are enough here |
| A calendar file or a link to other calendars | A new function with its own questions of privacy |
| Repeating tasks and times of day | New data; nobody asked for them |
| A new look of the Timeline | V49 and V98 changed it lately |
| Loosening the rule "a step not before its tasks" | The rule protects the plan; the missing part is the way through |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-112-1 to D-112-5: option A; building not approved | 25 Dec 2026 |
