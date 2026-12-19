# BRD detail – V52: Today: a calm, quick daily page that helps you finish what matters (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V52 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | Today is the page people should use most. Underneath it is sound: it lists steps and tasks due today or late, most important first; saves attitude and habits the moment they change; and reminds about the weekly review, undated steps, Streamline reminders and follow-ups. Using it is harder than it needs to be:<br>- **The day's work is far down the page.** Up to ten blocks stack in a fixed order. On a phone with a coach comment, the AI next-step card, a slipping step, the weekly review notice and the attitude card, **Priorities** starts three to four screens down.<br>- **There is no picture of the day.** Nothing says "5 to do, 2 late, 3 done". Finished items vanish on reload, so the user never sees what they achieved.<br>- **"Done" is the only action.** A late item can only be completed. It cannot be started, moved to another day or flagged as blocked, so late items pile up and the list becomes a list of guilt.<br>- **Ticking feels unsure and cannot be undone.** The tick box snaps back to empty while saving, then the whole page reloads; a mistaken tap on a phone completes the item with no undo. Errors appear at the top of the page, away from the row that failed.<br>- **Small rough edges**: dates such as "Overdue since 2026-12-01" are not written in the user's language; the attitude scale 1 to 5 has no words; a habit is archived by a small X with no confirmation; reminders are not links; the AI next step opens the task list, not the task; the page keeps yesterday's date if left open past midnight.<br>- **The day has no ending.** The daily review questions exist in Reviews but Today never offers them, and there is no moment to look at tomorrow.<br>V52 fixes these in three phases: **a clear start** (summary, order, notices), **act on each item** (done with undo, start, move, blocked, details), then **finish the day** (close the day, tomorrow, habits, phone, accessibility, close-out). |

## 2. Project Background

### Register of problem statements from the source BRDs

19 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Page order · **What happens today:** Up to ten blocks in fixed order: coach comments, What should I do now?, Steps that keep slipping, weekly review notice, undated steps notice, attitude, reminders, follow-ups due, **Priorities**, habits. The day's work comes ninth · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-02` | **Where:** Page top · **What happens today:** No summary of the day (to do, late, done); the subtitle is only the date · **Quality hurt:** E, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-03` | **Where:** Priorities · **What happens today:** Late and due-today items are one list; an item late for 30 days sits among today's work with only a red chip · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-04` | **Where:** Priorities · **What happens today:** Completed items disappear on reload; nothing shows what was done today · **Quality hurt:** P, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-05` | **Where:** Priorities · **What happens today:** The only action is the tick box (complete). No start, no move to another day, no "I'm blocked" · **Quality hurt:** F, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-06` | **Where:** Priorities · **What happens today:** The tick box is controlled as always empty, so it snaps back while saving; a second tap can send a second request; the whole page reloads after each tick · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-07` | **Where:** Priorities · **What happens today:** A mistaken tick cannot be undone from Today · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-08` | **Where:** Priorities · **What happens today:** The item title is not a link; only the dream name links (to the dream page). The owner is shown even when it is the user · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-09` | **Where:** Errors · **What happens today:** One error message at the top of the page for every action; on a phone the user does not see it · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-10` | **Where:** Dates · **What happens today:** "Overdue since {date}" and "The last one was {date}" show raw ISO dates (`2026-12-01`), not dates in the user's language · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-11` | **Where:** Notices · **What happens today:** Weekly review, undated steps, coach comments and slipping steps are separate full-width blocks with no priority between them and no way to hide them for the day · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-12` | **Where:** AI next step · **What happens today:** "What should I do now?" sits high on the page even when the list is short; its answer links to `/tasks` or `/steps`, not to the item · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-13` | **Where:** Attitude · **What happens today:** Numbers 1 to 5 without words; a note typed without a score is never saved and nothing says so · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-14` | **Where:** Reminders and follow-ups · **What happens today:** Two cards with similar purpose; Streamline reminders are plain text, not links; neither can be marked done from Today · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-15` | **Where:** Habits · **What happens today:** The X archives a habit at once, with no confirmation or undo; only the current streak shows, no week at a glance; small tick boxes (below 44 px touch target) · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-16` | **Where:** Empty state · **What happens today:** "Nothing is due today." with no next step (what is due next, or a link to the plan) · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-17` | **Where:** Date · **What happens today:** The date is set when the page loads; left open past midnight, it still shows and saves for yesterday · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-18` | **Where:** End of day · **What happens today:** No daily review on Today, no view of tomorrow · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |
| `P-19` | **Where:** Phone · **What happens today:** Ten stacked cards; small tick boxes; no sticky summary · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V52 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Open Today · **Current state:** Date, then up to ten cards; Priorities ninth · **Future state (V52):** Header: date and a **day summary** ("4 to do · 2 late · 3 done"), with a slim progress bar for today's items. Then **Notices** (one line each, most important first, at most three shown), then **Your day**<br>**Moment:** Notices · **Current state:** Separate full-width cards · **Future state (V52):** One **Notices** block: coach comment, weekly review due, steps that keep slipping, undated steps. Each is one line with its action and **Hide for today**<br>**Moment:** See the work · **Current state:** One mixed list · **Future state (V52):** **Your day** in three groups: **Late** (oldest first), **Due today** (most important first), **Done today** (collapsed, with count)<br>**Moment:** Finish an item · **Current state:** Box snaps back, page reloads, no undo · **Future state (V52):** The tick shows at once, the row moves to Done today, a snackbar says "Done: {title}. **Undo**" for 10 seconds<br>**Moment:** A late item · **Current state:** Only "complete" · **Future state (V52):** Row menu: **Done**, **Start** (In progress), **Move to…** (Tomorrow, Next week, Pick a date), **I'm blocked**, **Open details**<br>**Moment:** Blocked · **Current state:** Not possible here · **Future state (V52):** **I'm blocked** asks what is missing (knowledge, skill, time, money, decision, partner, motivation) and the reason; saves status Blocked with the reason; offers **Get help** (BRD 39)<br>**Moment:** Details · **Current state:** Only the dream links · **Future state (V52):** The title opens the record detail drawer (BRD 41); the dream stays as context text with its link<br>**Moment:** Errors · **Current state:** Top of page · **Future state (V52):** On the row that failed, with **Try again**; the row returns to its earlier state<br>**Moment:** AI next step · **Current state:** Large card high on the page · **Future state (V52):** A **Help me choose** button in the Your day header (when AI is on); the answer opens in a panel and each pick opens that item's drawer<br>**Moment:** Attitude · **Current state:** 1 to 5, no words · **Future state (V52):** **Check-in** with words: 1 Low, 2 Flat, 3 Steady, 4 Good, 5 Great; the note saves with or without a score<br>**Moment:** Reminders and follow-ups · **Current state:** Two cards, reminders not links · **Future state (V52):** One **Also today** block: follow-ups due and Streamline reminders, each a link with **Done** where the item allows it<br>**Moment:** Habits · **Current state:** Tick, streak, X · **Future state (V52):** Tick with a 44 px target, streak and the last 7 days as dots; **⋯ → Archive** with confirm and Undo<br>**Moment:** Nothing due · **Current state:** "Nothing is due today." · **Future state (V52):** "Nothing is due today. Next due: {title}, {date}." with **Start it early** and a link to the plan<br>**Moment:** Past midnight · **Current state:** Stays on yesterday · **Future state (V52):** On return to the page after midnight: "It is a new day." and Today reloads for the new date<br>**Moment:** End of day · **Current state:** Nothing · **Future state (V52):** **Close the day**: the daily review questions, prefilled from today's done, late and blocked items; save as a Daily review; then **Tomorrow** shows what is due |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Time blocks in an hour-by-hour view · **Why it was deleted:** A calendar product of its own; the plan holds dates, not times · **Can come back if:** Users ask to plan hours<br>**Candidate:** Browser push notifications · **Why it was deleted:** Email reminders exist; permissions and phone support are uneven · **Can come back if:** Users miss items despite email reminders<br>**Candidate:** Points, badges, levels · **Why it was deleted:** Risks making the plan a game; streaks and Done today already reward · **Can come back if:** Test users ask for more encouragement<br>**Candidate:** Drag to reorder the day · **Why it was deleted:** Order is by lateness and priority; a manual order must be stored and kept · **Can come back if:** Users often work in an order of their own<br>**Candidate:** A separate "Top 3 for today" list · **Why it was deleted:** Due today, most important first, already gives a top; adds a daily chore · **Can come back if:** See Q-52-3<br>**Candidate:** Snooze a notice for days · **Why it was deleted:** Hide for today is enough; notices return because they matter · **Can come back if:** Users find notices nagging<br>Kept, but **simplified**: Move offers three choices only (Tomorrow, Next week, Pick a date); Close the day asks the five daily questions and nothing more. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | The user knows what to do first within seconds of opening Today · **Measured by:** Test question (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | Daily check-in stays under five minutes on a phone (BRD 8 NFR-01) · **Measured by:** Test time (KPI-02) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | Late work is dealt with (done, moved or flagged), not left to pile up · **Measured by:** Database counts (KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | Today feels calm and forgiving · **Measured by:** SUS (KPI-04); test users who make an unrecoverable mistake (KPI-03) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-05` | Users close the day more often · **Measured by:** Daily reviews saved (KPI-06) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Test users who say correctly what to do first within 10 seconds of opening Today · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Time for the five test tasks on a phone · **Source:** Usability test · **Proposed target:** Under 5 minutes for 4 of 5 users | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Test users who make a mistake they cannot undo · **Source:** Usability test · **Proposed target:** 0 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | System Usability Scale (SUS) for Today · **Source:** Usability test · **Proposed target:** 75 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | Steps and tasks late more than 14 days, per active user · **Source:** Database counts · **Proposed target:** 30% fewer than the baseline after 8 weeks | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Daily reviews saved per active user per week · **Source:** Database counts · **Proposed target:** Double the baseline after 8 weeks | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V52 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are proposals (Q-52-6). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - The Today page (`/today`) and its blocks: day summary, notices, priorities, done today, attitude check-in, reminders and follow-ups, habits, AI next step, steps that keep slipping, empty state.<br>- Row actions on a step or task from Today: done, undo, start, move to another day, I'm blocked, open details.<br>- Close the day (a short daily review from Today) and a look at tomorrow.<br>- `GET /api/daily-plan` (new fields) and the small endpoints the row actions need.<br>- Phone layout, accessibility, English and Khmer wording. |
| 4. Scope › 4.2 Out of scope | Removed under step 2 (see §7.6):<br>- A calendar or time-blocking view of the day (hours).<br>- Push notifications from the browser.<br>- Gamification (points, badges, levels).<br>- Editing the plan structure (new goals, new steps) from Today, beyond what the record detail drawer already offers.<br>- More than three habits (BRD 8 FR-13 unchanged).<br>Unchanged: the rule of what is due (due today or late; not Completed or Paused), the status rules (a blocked task needs a blocker reason; completion rules for steps and goals), progress calculation, AI allowance and consent, coach comment rules (D-6), D-23-3. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

6 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | Users use Today as described in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | Tasks already record when they were completed; steps gain a nullable `completed_at` (not backfilled) | 12.1 Assumptions | Assumption recorded |
| `A-03` | Existing status and date endpoints can return the updated item so Today can update one row | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | BRD 41 record detail drawer, BRD 39 Get help, BRD 42 / 48 follow-ups, BRD 49 Move dates (built) | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Five test participants and a design reviewer, phases 1 and 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Khmer reviewer, including the five attitude words and relative dates | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

29 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-52-01` | **Day summary**: under the date, "{n} to do · {n} late · {n} done" and a thin progress bar (done ÷ (done + to do + late)) for today's items. Counts are links that scroll to their group. Announced to screen readers when it changes · **Serves:** E, U · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-02` | **Page order**: header and summary, Notices, Your day (Late, Due today, Done today), Also today, Check-in, Habits, Close the day. The order is the same every day · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-03` | **Notices block**: one line per notice, in this order: coach comment (unread), weekly review due, steps that keep slipping, undated steps. At most three shown, with "{n} more" to expand. Each line has its own action (Read, Start review, Get ideas, Set dates) and **Hide for today**, which hides it until the next day on this device. Nothing shows when there is nothing to say · **Serves:** E, P · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-04` | **Groups**: **Late** (due before today, oldest first, then priority), **Due today** (priority, then title), **Done today** (steps and tasks completed today, collapsed by default, with count). An empty group is not shown · **Serves:** E · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-05` | **Row**: tick box (44 × 44 px target), title as a button that opens the record detail drawer (BRD 41), kind and code, the dream as context text with its link, priority badge, owner only when not the user, and for late items "Late since {date}" in the user's language and date format ("3 days late" when under a week) · **Serves:** E, F · **BR:** 7, 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-06` | **Done with undo**: ticking shows the tick at once, moves the row to Done today and shows "Done: {title}" with **Undo** for 10 seconds. Undo restores the previous status and progress. Repeated taps while saving send one request. The server's completion rules still apply; if it refuses, the row returns with the server's reason and **Try again** · **Serves:** P, F · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-07` | **Row menu (⋯)**: **Start** (status In progress, shown when Not Started or Waiting), **Move to…** (Tomorrow, Next week = next Monday, Pick a date), **I'm blocked**, **Open details**. Move changes the due date (task) or target date (step) and shows "Moved to {date}. **Undo**" · **Serves:** F, U · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-08` | **I'm blocked**: a short dialog asks what is missing (knowledge, skill, time, money, decision, partner, motivation) and a reason (required, as the blocked-task rule asks). It saves status Blocked with the reason, and offers **Get help** (BRD 39) with the missing kind already chosen · **Serves:** U · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-09` | **Errors on the row**: a failed action shows its message under that row with Try again; the page-wide error appears only when the day cannot load · **Serves:** E · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-10` | **Update only what changed**: after an action, Today updates the row and the summary from the response; it does not reload the whole day or show the page spinner · **Serves:** F, P · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-11` | **Help me choose** (AI on only): a button in the Your day header opens the existing next-step panel (AI-FR-12, minutes available, unchanged rules); each pick opens that item's drawer, not a list page · **Serves:** F · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-12` | **Steps that keep slipping**: become a notice ("{n} steps keep slipping") whose **Get ideas** opens the existing rescue panel (AI-FR-11) in a drawer; the list itself still needs no AI · **Serves:** E · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-13` | **Also today**: follow-ups due within three days (BRD 42) and Streamline reminders in one list, each a link to its record; **Done** where the follow-up or item can be completed from a row (same undo as FR-52-06) · **Serves:** F · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-14` | **Check-in**: the attitude scale shows a word under each number (1 Low, 2 Flat, 3 Steady, 4 Good, 5 Great); the note saves on its own when typed without a score, with "Saved" shown · **Serves:** E, P · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-15` | **Habits**: 44 px tick target; current streak and the last seven days as dots (done / not done, with text for screen readers); archive moves to **⋯ → Archive** with "Archive {name}? Its history is kept." and Undo · **Serves:** P · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-16` | **Empty day**: when nothing is due or late: "Nothing is due today." plus the next due item ("Next due: {title}, {date}") with **Start it early** (status In progress), and a link to the plan. When the plan is empty, a link to create the first dream · **Serves:** U · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-17` | **New day**: when the page becomes visible again and the local date has changed, it shows "It is a new day." and loads the new date; check-in, habits and Close the day then save to the new date · **Serves:** P · **BR:** 14 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-18` | **Close the day**: a block at the end (and a header link after 17:00 local time) opens a short form with the five daily review questions. Answers are prefilled from the day: done today, items moved or started, late items, blocked items, and the first item due tomorrow. Saving creates a Daily review (Reviews page, unchanged); when today's Daily review exists, the block says "Day closed" with **Edit** · **Serves:** U · **BR:** 13, 15 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-19` | **Tomorrow**: after Close the day, and from a **Tomorrow** link in the header, a read-only list of what is due tomorrow, with Move on each row · **Serves:** U · **BR:** 13 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-52-20` | **Calm wording**: late items say "Late since …", never "Failed"; when late items exceed five, a line "Lots of late items? Move the ones that can wait." with a link to Move dates (BRD 49) · **Serves:** P · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-21` | **Phone (below 600 px)**: the summary stays visible at the top while scrolling the day; rows use the full width; the row menu opens as a bottom sheet; the bottom navigation is unchanged · **Serves:** E, F · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-22` | **API**: `GET /api/daily-plan` adds `doneToday` (steps and tasks completed on the date), `nextDue` (first item due after the date), `dailyReviewId` (today's Daily review, if any) and splits `late` from `dueToday`. A new nullable `completed_at` on vision steps (migration; empty for steps completed before V52) lets steps appear in Done today. Row actions use existing status and date endpoints; the I'm blocked dialog uses the existing blocked rule · **Serves:** U · **BR:** 11, 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-23` | **Usability test**: `docs/UX_TEST_TODAY.md`, five tasks on a phone (say what to do first; finish two items and undo one; move a late item to next week; flag an item as blocked and open Get help; close the day), five users before (phase 1) and after (phase 3) · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-52-24` | Docs: `UAT_V52.md`, user guide (Today), API (daily plan), CHANGELOG, `km-review-v52.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-52-01` | Know what to do first (Morning planner) | 10. User stories and acceptance criteria | Built |
| `US-52-02` | Finish safely (Busy doer) | US-52-01 – Know what to do first | Built |
| `US-52-03` | Deal with late work (Behind on the plan) | US-52-02 – Finish safely | Built |
| `US-52-04` | Close the day (Evening reviewer) | US-52-03 – Deal with late work | Built |
| `US-52-05` | Small comforts (All) | US-52-04 – Close the day | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

15 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-52-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about the user | 7.1 Step 1 – Question every requirement | Built |
| `BR-52-02` | No change alters what counts as due, status rules, progress, AI rules, coach rules or D-23-3 · **Requested by:** Product owner · **Why:** Trust in the plan | 7.1 Step 1 – Question every requirement | Built |
| `BR-52-03` | Today's page is tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-52-04` | Remove four full-width notice cards; one Notices block replaces them · **Requested by:** Design reviewer · **Why:** P-01, P-11 | 7.2 Step 2 – Delete | Built |
| `BR-52-05` | Remove the separate Reminders card; it joins follow-ups in Also today · **Requested by:** Planner · **Why:** P-14 | 7.2 Step 2 – Delete | Built |
| `BR-52-06` | Remove the always-open AI next-step card; it becomes a button · **Requested by:** Design reviewer · **Why:** P-01, P-12 | 7.2 Step 2 – Delete | Built |
| `BR-52-07` | Remove the owner from rows where the owner is the user · **Requested by:** Planner · **Why:** P-08 | 7.2 Step 2 – Delete | Built |
| `BR-52-08` | The day's work comes first after a one-line summary · **Requested by:** Planner · **Why:** P-01, P-02 | 7.3 Step 3 – Simplify | Built |
| `BR-52-09` | Late and due-today work are separate groups · **Requested by:** Planner · **Why:** P-03 | 7.3 Step 3 – Simplify | Built |
| `BR-52-10` | Messages say what happened and what to do next, on the row they concern · **Requested by:** Design reviewer · **Why:** P-09, P-13 | 7.3 Step 3 – Simplify | Built |
| `BR-52-11` | Done, start, move and blocked are one or two taps from the row · **Requested by:** Planner · **Why:** P-05 | 7.4 Step 4 – Accelerate | Built |
| `BR-52-12` | Ticks show at once and can be undone; only the changed row updates · **Requested by:** Planner · **Why:** P-06, P-07 | 7.4 Step 4 – Accelerate | Built |
| `BR-52-13` | Close the day takes under two minutes, with answers prefilled · **Requested by:** Planner · **Why:** P-18 | 7.4 Step 4 – Accelerate | Built |
| `BR-52-14` | Today follows the calendar day without a reload by hand · **Requested by:** Planner · **Why:** P-17 | 7.5 Step 5 – Automate | Built |
| `BR-52-15` | The daily review answers are drafted from the day's records (no AI needed) · **Requested by:** Planner · **Why:** P-18 | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the Today UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-52-01` | **Area:** Performance · **Requirement:** Today loads in under 1 s with 50 due or late items, 3 habits and 20 follow-ups; a tick shows in under 100 ms (before the server answers) | 9. Non-functional requirements | Built |
| `NFR-52-02` | **Area:** Speed of use · **Requirement:** The five test tasks of FR-52-23 take under five minutes in total on a phone (BRD 8 NFR-01) | 9. Non-functional requirements | Built |
| `NFR-52-03` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Touch targets at least 44 × 44 px; undo snackbars stay until focus leaves them for keyboard and screen-reader users; groups are headed regions; habit dots have text | 9. Non-functional requirements | Built |
| `NFR-52-04` | **Area:** Reliability · **Requirement:** Optimistic updates roll back exactly on failure; an undo after the snackbar closes is not possible and is not offered | 9. Non-functional requirements | Built |
| `NFR-52-05` | **Area:** Privacy · **Requirement:** Today shows the user's own data only; coach comments follow D-6; Hide for today is stored on the device, not on the server; admins never see plan data (D-23-3) | 9. Non-functional requirements | Built |
| `NFR-52-06` | **Area:** Security · **Requirement:** New and changed endpoints are user-scoped (404 otherwise) and in the access sweep | 9. Non-functional requirements | Built |
| `NFR-52-07` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

18 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-52-01` | **Given:** 4 items due today, 2 late, 1 done, a coach comment and the weekly review due · **When:** I open Today on a phone · **Then:** The summary "4 to do · 2 late · 1 done" is first; two notice lines follow; the Late group starts on the first screen | US-52-01 – Know what to do first | Built; UAT result not recorded |
| `AC-52-02` | **Given:** 5 notices · **When:** I open Today · **Then:** Three lines show with "2 more" | US-52-01 – Know what to do first | Built; UAT result not recorded |
| `AC-52-03` | **Given:** The weekly review notice · **When:** I choose Hide for today · **Then:** It is gone until tomorrow on this device | US-52-01 – Know what to do first | Built; UAT result not recorded |
| `AC-52-04` | **Given:** A task due today · **When:** I tick it · **Then:** The tick shows at once; it moves to Done today; "Done: {title}. Undo" shows; the summary updates; the page does not reload | US-52-02 – Finish safely | Built; UAT result not recorded |
| `AC-52-05` | **Given:** That snackbar · **When:** I choose Undo · **Then:** The task returns to Due today with its earlier status and progress | US-52-02 – Finish safely | Built; UAT result not recorded |
| `AC-52-06` | **Given:** The network fails · **When:** I tick a task · **Then:** The row returns to unticked with the message and Try again under it | US-52-02 – Finish safely | Built; UAT result not recorded |
| `AC-52-07` | **Given:** A row · **When:** I double-tap the tick box · **Then:** One request is sent | US-52-02 – Finish safely | Built; UAT result not recorded |
| `AC-52-08` | **Given:** A task late since 1 Dec · **When:** I look at its row (Khmer) · **Then:** "Late since" with the date in Khmer | US-52-03 – Deal with late work | Built; UAT result not recorded |
| `AC-52-09` | **Given:** That task · **When:** I choose ⋯ → Move to… → Next week · **Then:** Its due date is next Monday; it leaves Today; "Moved to {date}. Undo" shows | US-52-03 – Deal with late work | Built; UAT result not recorded |
| `AC-52-10` | **Given:** A task · **When:** I choose I'm blocked, pick Partner and type a reason · **Then:** It is saved as Blocked with the reason; Get help opens with Partner chosen | US-52-03 – Deal with late work | Built; UAT result not recorded |
| `AC-52-11` | **Given:** I'm blocked without a reason · **When:** I try to save · **Then:** The dialog asks for the reason; nothing is saved | US-52-03 – Deal with late work | Built; UAT result not recorded |
| `AC-52-12` | **Given:** 3 done today, 1 blocked, 2 late · **When:** I open Close the day · **Then:** The five questions are prefilled with those items; I can edit any answer | US-52-04 – Close the day | Built; UAT result not recorded |
| `AC-52-13` | **Given:** I save · **Then:** A Daily review dated today appears on Reviews; Today says "Day closed" with Edit; Tomorrow shows what is due tomorrow | US-52-04 – Close the day | Built; UAT result not recorded |
| `AC-52-14` | **Given:** Today left open from 23:50 · **When:** I return at 00:10 · **Then:** "It is a new day." and the new date's items | US-52-05 – Small comforts | Built; UAT result not recorded |
| `AC-52-15` | **Given:** A habit · **When:** I choose ⋯ → Archive and confirm · **Then:** It is archived with Undo; its history is kept | US-52-05 – Small comforts | Built; UAT result not recorded |
| `AC-52-16` | **Given:** Nothing due · **When:** I open Today · **Then:** "Nothing is due today." with the next due item and Start it early | US-52-05 – Small comforts | Built; UAT result not recorded |
| `AC-52-17` | **Given:** AI on · **When:** I choose Help me choose and pick a suggestion · **Then:** That item's drawer opens | US-52-05 – Small comforts | Built; UAT result not recorded |
| `AC-52-18` | **Given:** A 360 px screen · **When:** I scroll Today · **Then:** The summary stays at the top; no sideways scroll; the row menu is a bottom sheet | US-52-05 – Small comforts | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 13, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – **Today** page user experience<br>**Item:** Version · **Value:** 52.0.0 – Draft<br>**Item:** Date · **Value:** 13 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-52-1)<br>**Item:** Parent documents · **Value:** BRD 8 (FR-12, FR-13, FR-67, FR-68, FR-70, NFR-01: the day in under five minutes on a phone), BRD 9 (AI-FR-11 steps that keep slipping, AI-FR-12 next best step, coach comments), BRD 15 (habit suggestions, AH-FR-26), BRD 32 / 45 (Streamline reminders), BRD 39 (Get help), BRD 41 (record detail drawer), BRD 42 / 48 (follow-ups due), BRD 23 (D-23-3)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 52.0.0 · **Change:** First draft. Today was built in BRD 8 as one list of due work plus attitude and habits. Since then, seven more cards have been added on top (coach comments, next best step, slipping steps, weekly review, undated steps, Streamline reminders, follow-ups due). V52 improves the whole daily experience: what the page shows first, how work is finished, moved or flagged as blocked, how the day is closed, and how it works on a phone. It changes no status rule, progress formula, AI rule, coach rule or privacy rule · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has when they use Today: how easy it is, how efficient and pleasant it feels, and whether it actually helps them do the day's most important work. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** On opening Today, does the user know at once what to do first, and what each control does? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How many taps and how much scrolling to finish, move or flag the day's work? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does the page feel calm, forgiving (undo, no lost text) and encouraging rather than guilt-making? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Does the user leave Today having moved their plan forward, and with tomorrow ready? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data exists. This BRD rests on:<br>- **A heuristic review as built** (13 Dec 2026): `TodayPage.tsx`, `CoachCommentsCard.tsx`, `NextStepCard.tsx`, `SlippingStepsCard.tsx`, `useFollowUps.ts`, `DailyPlanService.java` and `StreamlineReminders.java` (names, order, copy, what each action does). Each problem in §3.1 points at what the page does today.<br>- **The page's own promise.** BRD 8 NFR-01: the day in under five minutes on a phone. V52 measures against it.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-52-6).<br>Assumption A-01: the main user opens Today once or twice a day, mostly on a phone, with 3 to 15 steps and tasks due or late, and 1 to 3 habits. |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Usability test on today's page (FR-52-23); day summary, page order, Notices, groups, rows, empty day, calm wording (FR-52-01 to 05, 12, 16, 20); API fields and step `completed_at` migration (FR-52-22) · **Why this order:** Baseline, then a page that shows what to do first<br>**Phase:** 2 · **Content:** Done with undo, row menu, I'm blocked, row errors, update only what changed (FR-52-06 to 10); Help me choose, Also today, check-in, habits (FR-52-11, 13 to 15) · **Why this order:** Acting on each item, quickly and safely<br>**Phase:** 3 · **Content:** New day, Close the day, Tomorrow (FR-52-17 to 19); phone (FR-52-21); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-52-23, 24) · **Why this order:** Finishing the day, then measure and release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Move makes it easy to keep pushing work back · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** A moved step that goes late again still shows in Steps that keep slipping (AI-FR-11); Close the day lists what was moved | 12.4 Risks | Risk recorded in V52 |
| `R-02` | Hiding notices hides something important · **Likelihood:** Low · **Impact:** Medium · **Mitigation:** Hide for today only; notices return the next day | 12.4 Risks | Risk recorded in V52 |
| `R-03` | Optimistic ticks show "done" for work the server refuses (e.g. a step with open tasks) · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Rollback with the server's reason on the row (FR-52-06) | 12.4 Risks | Risk recorded in V52 |
| `R-04` | Close the day feels like a chore · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Prefilled, optional, five questions; no reminders added | 12.4 Risks | Risk recorded in V52 |
| `R-05` | Steps completed before V52 never show in Done today · **Likelihood:** High · **Impact:** Low · **Mitigation:** Only affects the first day; stated in the CHANGELOG | 12.4 Risks | Risk recorded in V52 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Due rule, status rules, progress, AI allowance and consent, coach access unchanged (BR-52-02).<br>- Undo restores the earlier state through the normal endpoints; no hidden history table.<br>- No book text in the interface. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope · **Named person:** To be named (Q-52-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording, dates · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Morning planner** (phone, 3 minutes) · **Goal:** See what matters today and start · **What V52 gives them:** Day summary, today's work first, notices folded into one line<br>**Persona:** **Busy doer** (during the day) · **Goal:** Tick things off fast and safely · **What V52 gives them:** Instant tick with undo, row actions, errors on the row<br>**Persona:** **Behind on the plan** · **Goal:** Deal with late work without shame · **What V52 gives them:** Late items grouped, **Move** and **I'm blocked**, calm wording<br>**Persona:** **Evening reviewer** · **Goal:** Close the day and set up tomorrow · **What V52 gives them:** **Close the day** with answers prefilled, tomorrow at a glance<br>**Persona:** **Coach** · **Goal:** Unchanged · **What V52 gives them:** Still reads only what participants share (D-6) |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

7 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-52-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-52-2` | Should Today become the home page after sign-in instead of the Dashboard? · **Proposed answer:** No for V52; decide after the phase 3 test | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-52-3` | Should users pin up to three items as "Focus" for the day (BRD 8 BR-13, laser-accurate priorities)? · **Proposed answer:** Not in V52 (§7.6); ask in the usability test | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-52-4` | Should Hide for today be stored on the server so it follows the user across devices? · **Proposed answer:** No, device only | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-52-5` | Are the five attitude words right in English and Khmer? · **Proposed answer:** Khmer reviewer to confirm | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-52-6` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-52-7` | Should Close the day show after 17:00 or at a time the user sets? · **Proposed answer:** 17:00 local, no setting | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
