# BRD – Today: a calm, quick daily page that helps you finish what matters (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Today** page user experience |
| Version | 52.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-52-1) |
| Parent documents | BRD 8 (FR-12, FR-13, FR-67, FR-68, FR-70, NFR-01: the day in under five minutes on a phone), BRD 9 (AI-FR-11 steps that keep slipping, AI-FR-12 next best step, coach comments), BRD 15 (habit suggestions, AH-FR-26), BRD 32 / 45 (Streamline reminders), BRD 39 (Get help), BRD 41 (record detail drawer), BRD 42 / 48 (follow-ups due), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 52.0.0 | First draft. Today was built in BRD 8 as one list of due work plus attitude and habits. Since then, seven more cards have been added on top (coach comments, next best step, slipping steps, weekly review, undated steps, Streamline reminders, follow-ups due). V52 improves the whole daily experience: what the page shows first, how work is finished, moved or flagged as blocked, how the day is closed, and how it works on a phone. It changes no status rule, progress formula, AI rule, coach rule or privacy rule | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has when they use Today: how easy it is, how efficient and
pleasant it feels, and whether it actually helps them do the day's most important work. Each requirement names the
quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | On opening Today, does the user know at once what to do first, and what each control does? | E |
| **Efficient** | How many taps and how much scrolling to finish, move or flag the day's work? | F |
| **Pleasant** | Does the page feel calm, forgiving (undo, no lost text) and encouraging rather than guilt-making? | P |
| **Useful** | Does the user leave Today having moved their plan forward, and with tomorrow ready? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `TodayPage.tsx`, `CoachCommentsCard.tsx`, `NextStepCard.tsx`,
  `SlippingStepsCard.tsx`, `useFollowUps.ts`, `DailyPlanService.java` and `StreamlineReminders.java` (names, order,
  copy, what each action does). Each problem in §3.1 points at what the page does today.
- **The page's own promise.** BRD 8 NFR-01: the day in under five minutes on a phone. V52 measures against it.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-52-6).

Assumption A-01: the main user opens Today once or twice a day, mostly on a phone, with 3 to 15 steps and tasks due
or late, and 1 to 3 habits.

---

## 2. Executive summary

Today is the page people should use most. Underneath it is sound: it lists steps and tasks due today or late, most
important first; saves attitude and habits the moment they change; and reminds about the weekly review, undated steps,
Streamline reminders and follow-ups. Using it is harder than it needs to be:

- **The day's work is far down the page.** Up to ten blocks stack in a fixed order. On a phone with a coach comment,
  the AI next-step card, a slipping step, the weekly review notice and the attitude card, **Priorities** starts three to
  four screens down.
- **There is no picture of the day.** Nothing says "5 to do, 2 late, 3 done". Finished items vanish on reload, so the
  user never sees what they achieved.
- **"Done" is the only action.** A late item can only be completed. It cannot be started, moved to another day or
  flagged as blocked, so late items pile up and the list becomes a list of guilt.
- **Ticking feels unsure and cannot be undone.** The tick box snaps back to empty while saving, then the whole page
  reloads; a mistaken tap on a phone completes the item with no undo. Errors appear at the top of the page, away from
  the row that failed.
- **Small rough edges**: dates such as "Overdue since 2026-12-01" are not written in the user's language; the attitude
  scale 1 to 5 has no words; a habit is archived by a small X with no confirmation; reminders are not links; the AI
  next step opens the task list, not the task; the page keeps yesterday's date if left open past midnight.
- **The day has no ending.** The daily review questions exist in Reviews but Today never offers them, and there is no
  moment to look at tomorrow.

V52 fixes these in three phases: **a clear start** (summary, order, notices), **act on each item** (done with undo,
start, move, blocked, details), then **finish the day** (close the day, tomorrow, habits, phone, accessibility,
close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Page order | Up to ten blocks in fixed order: coach comments, What should I do now?, Steps that keep slipping, weekly review notice, undated steps notice, attitude, reminders, follow-ups due, **Priorities**, habits. The day's work comes ninth | E, F |
| P-02 | Page top | No summary of the day (to do, late, done); the subtitle is only the date | E, U |
| P-03 | Priorities | Late and due-today items are one list; an item late for 30 days sits among today's work with only a red chip | E, P |
| P-04 | Priorities | Completed items disappear on reload; nothing shows what was done today | P, U |
| P-05 | Priorities | The only action is the tick box (complete). No start, no move to another day, no "I'm blocked" | F, U |
| P-06 | Priorities | The tick box is controlled as always empty, so it snaps back while saving; a second tap can send a second request; the whole page reloads after each tick | P |
| P-07 | Priorities | A mistaken tick cannot be undone from Today | P |
| P-08 | Priorities | The item title is not a link; only the dream name links (to the dream page). The owner is shown even when it is the user | F |
| P-09 | Errors | One error message at the top of the page for every action; on a phone the user does not see it | E |
| P-10 | Dates | "Overdue since {date}" and "The last one was {date}" show raw ISO dates (`2026-12-01`), not dates in the user's language | P |
| P-11 | Notices | Weekly review, undated steps, coach comments and slipping steps are separate full-width blocks with no priority between them and no way to hide them for the day | E, P |
| P-12 | AI next step | "What should I do now?" sits high on the page even when the list is short; its answer links to `/tasks` or `/steps`, not to the item | F |
| P-13 | Attitude | Numbers 1 to 5 without words; a note typed without a score is never saved and nothing says so | E, P |
| P-14 | Reminders and follow-ups | Two cards with similar purpose; Streamline reminders are plain text, not links; neither can be marked done from Today | F |
| P-15 | Habits | The X archives a habit at once, with no confirmation or undo; only the current streak shows, no week at a glance; small tick boxes (below 44 px touch target) | P |
| P-16 | Empty state | "Nothing is due today." with no next step (what is due next, or a link to the plan) | U |
| P-17 | Date | The date is set when the page loads; left open past midnight, it still shows and saves for yesterday | P |
| P-18 | End of day | No daily review on Today, no view of tomorrow | U |
| P-19 | Phone | Ten stacked cards; small tick boxes; no sticky summary | E, F |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | The user knows what to do first within seconds of opening Today | Test question (KPI-01) |
| OBJ-02 | Daily check-in stays under five minutes on a phone (BRD 8 NFR-01) | Test time (KPI-02) |
| OBJ-03 | Late work is dealt with (done, moved or flagged), not left to pile up | Database counts (KPI-05) |
| OBJ-04 | Today feels calm and forgiving | SUS (KPI-04); test users who make an unrecoverable mistake (KPI-03) |
| OBJ-05 | Users close the day more often | Daily reviews saved (KPI-06) |

---

## 4. Scope

### 4.1 In scope

- The Today page (`/today`) and its blocks: day summary, notices, priorities, done today, attitude check-in,
  reminders and follow-ups, habits, AI next step, steps that keep slipping, empty state.
- Row actions on a step or task from Today: done, undo, start, move to another day, I'm blocked, open details.
- Close the day (a short daily review from Today) and a look at tomorrow.
- `GET /api/daily-plan` (new fields) and the small endpoints the row actions need.
- Phone layout, accessibility, English and Khmer wording.

### 4.2 Out of scope

Removed under step 2 (see §7.6):

- A calendar or time-blocking view of the day (hours).
- Push notifications from the browser.
- Gamification (points, badges, levels).
- Editing the plan structure (new goals, new steps) from Today, beyond what the record detail drawer already offers.
- More than three habits (BRD 8 FR-13 unchanged).

Unchanged: the rule of what is due (due today or late; not Completed or Paused), the status rules (a blocked task needs
a blocker reason; completion rules for steps and goals), progress calculation, AI allowance and consent, coach comment
rules (D-6), D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope | To be named (Q-52-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording, dates | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V52 gives them |
| --- | --- | --- |
| **Morning planner** (phone, 3 minutes) | See what matters today and start | Day summary, today's work first, notices folded into one line |
| **Busy doer** (during the day) | Tick things off fast and safely | Instant tick with undo, row actions, errors on the row |
| **Behind on the plan** | Deal with late work without shame | Late items grouped, **Move** and **I'm blocked**, calm wording |
| **Evening reviewer** | Close the day and set up tomorrow | **Close the day** with answers prefilled, tomorrow at a glance |
| **Coach** | Unchanged | Still reads only what participants share (D-6) |

---

## 6. Current-state vs future-state journey

| Moment | Current state | Future state (V52) |
| --- | --- | --- |
| Open Today | Date, then up to ten cards; Priorities ninth | Header: date and a **day summary** ("4 to do · 2 late · 3 done"), with a slim progress bar for today's items. Then **Notices** (one line each, most important first, at most three shown), then **Your day** |
| Notices | Separate full-width cards | One **Notices** block: coach comment, weekly review due, steps that keep slipping, undated steps. Each is one line with its action and **Hide for today** |
| See the work | One mixed list | **Your day** in three groups: **Late** (oldest first), **Due today** (most important first), **Done today** (collapsed, with count) |
| Finish an item | Box snaps back, page reloads, no undo | The tick shows at once, the row moves to Done today, a snackbar says "Done: {title}. **Undo**" for 10 seconds |
| A late item | Only "complete" | Row menu: **Done**, **Start** (In progress), **Move to…** (Tomorrow, Next week, Pick a date), **I'm blocked**, **Open details** |
| Blocked | Not possible here | **I'm blocked** asks what is missing (knowledge, skill, time, money, decision, partner, motivation) and the reason; saves status Blocked with the reason; offers **Get help** (BRD 39) |
| Details | Only the dream links | The title opens the record detail drawer (BRD 41); the dream stays as context text with its link |
| Errors | Top of page | On the row that failed, with **Try again**; the row returns to its earlier state |
| AI next step | Large card high on the page | A **Help me choose** button in the Your day header (when AI is on); the answer opens in a panel and each pick opens that item's drawer |
| Attitude | 1 to 5, no words | **Check-in** with words: 1 Low, 2 Flat, 3 Steady, 4 Good, 5 Great; the note saves with or without a score |
| Reminders and follow-ups | Two cards, reminders not links | One **Also today** block: follow-ups due and Streamline reminders, each a link with **Done** where the item allows it |
| Habits | Tick, streak, X | Tick with a 44 px target, streak and the last 7 days as dots; **⋯ → Archive** with confirm and Undo |
| Nothing due | "Nothing is due today." | "Nothing is due today. Next due: {title}, {date}." with **Start it early** and a link to the plan |
| Past midnight | Stays on yesterday | On return to the page after midnight: "It is a new day." and Today reloads for the new date |
| End of day | Nothing | **Close the day**: the daily review questions, prefilled from today's done, late and blocked items; save as a Daily review; then **Tomorrow** shows what is due |

---

## 7. Business requirements

The five-step method is applied to the Today UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-52-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-52-02 | No change alters what counts as due, status rules, progress, AI rules, coach rules or D-23-3 | Product owner | Trust in the plan |
| BR-52-03 | Today's page is tested with five users before changes ship, and again after | Design reviewer | Measure first |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-52-04 | Remove four full-width notice cards; one Notices block replaces them | Design reviewer | P-01, P-11 |
| BR-52-05 | Remove the separate Reminders card; it joins follow-ups in Also today | Planner | P-14 |
| BR-52-06 | Remove the always-open AI next-step card; it becomes a button | Design reviewer | P-01, P-12 |
| BR-52-07 | Remove the owner from rows where the owner is the user | Planner | P-08 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-52-08 | The day's work comes first after a one-line summary | Planner | P-01, P-02 |
| BR-52-09 | Late and due-today work are separate groups | Planner | P-03 |
| BR-52-10 | Messages say what happened and what to do next, on the row they concern | Design reviewer | P-09, P-13 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-52-11 | Done, start, move and blocked are one or two taps from the row | Planner | P-05 |
| BR-52-12 | Ticks show at once and can be undone; only the changed row updates | Planner | P-06, P-07 |
| BR-52-13 | Close the day takes under two minutes, with answers prefilled | Planner | P-18 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-52-14 | Today follows the calendar day without a reload by hand | Planner | P-17 |
| BR-52-15 | The daily review answers are drafted from the day's records (no AI needed) | Planner | P-18 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Time blocks in an hour-by-hour view | A calendar product of its own; the plan holds dates, not times | Users ask to plan hours |
| Browser push notifications | Email reminders exist; permissions and phone support are uneven | Users miss items despite email reminders |
| Points, badges, levels | Risks making the plan a game; streaks and Done today already reward | Test users ask for more encouragement |
| Drag to reorder the day | Order is by lateness and priority; a manual order must be stored and kept | Users often work in an order of their own |
| A separate "Top 3 for today" list | Due today, most important first, already gives a top; adds a daily chore | See Q-52-3 |
| Snooze a notice for days | Hide for today is enough; notices return because they matter | Users find notices nagging |

Kept, but **simplified**: Move offers three choices only (Tomorrow, Next week, Pick a date); Close the day asks the five
daily questions and nothing more.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-52-01 | **Day summary**: under the date, "{n} to do · {n} late · {n} done" and a thin progress bar (done ÷ (done + to do + late)) for today's items. Counts are links that scroll to their group. Announced to screen readers when it changes | E, U | 8 | Must |
| FR-52-02 | **Page order**: header and summary, Notices, Your day (Late, Due today, Done today), Also today, Check-in, Habits, Close the day. The order is the same every day | E | 8 | Must |
| FR-52-03 | **Notices block**: one line per notice, in this order: coach comment (unread), weekly review due, steps that keep slipping, undated steps. At most three shown, with "{n} more" to expand. Each line has its own action (Read, Start review, Get ideas, Set dates) and **Hide for today**, which hides it until the next day on this device. Nothing shows when there is nothing to say | E, P | 4 | Must |
| FR-52-04 | **Groups**: **Late** (due before today, oldest first, then priority), **Due today** (priority, then title), **Done today** (steps and tasks completed today, collapsed by default, with count). An empty group is not shown | E | 9 | Must |
| FR-52-05 | **Row**: tick box (44 × 44 px target), title as a button that opens the record detail drawer (BRD 41), kind and code, the dream as context text with its link, priority badge, owner only when not the user, and for late items "Late since {date}" in the user's language and date format ("3 days late" when under a week) | E, F | 7, 11 | Must |
| FR-52-06 | **Done with undo**: ticking shows the tick at once, moves the row to Done today and shows "Done: {title}" with **Undo** for 10 seconds. Undo restores the previous status and progress. Repeated taps while saving send one request. The server's completion rules still apply; if it refuses, the row returns with the server's reason and **Try again** | P, F | 12 | Must |
| FR-52-07 | **Row menu (⋯)**: **Start** (status In progress, shown when Not Started or Waiting), **Move to…** (Tomorrow, Next week = next Monday, Pick a date), **I'm blocked**, **Open details**. Move changes the due date (task) or target date (step) and shows "Moved to {date}. **Undo**" | F, U | 11 | Must |
| FR-52-08 | **I'm blocked**: a short dialog asks what is missing (knowledge, skill, time, money, decision, partner, motivation) and a reason (required, as the blocked-task rule asks). It saves status Blocked with the reason, and offers **Get help** (BRD 39) with the missing kind already chosen | U | 11 | Must |
| FR-52-09 | **Errors on the row**: a failed action shows its message under that row with Try again; the page-wide error appears only when the day cannot load | E | 10 | Must |
| FR-52-10 | **Update only what changed**: after an action, Today updates the row and the summary from the response; it does not reload the whole day or show the page spinner | F, P | 12 | Must |
| FR-52-11 | **Help me choose** (AI on only): a button in the Your day header opens the existing next-step panel (AI-FR-12, minutes available, unchanged rules); each pick opens that item's drawer, not a list page | F | 6 | Must |
| FR-52-12 | **Steps that keep slipping**: become a notice ("{n} steps keep slipping") whose **Get ideas** opens the existing rescue panel (AI-FR-11) in a drawer; the list itself still needs no AI | E | 4 | Must |
| FR-52-13 | **Also today**: follow-ups due within three days (BRD 42) and Streamline reminders in one list, each a link to its record; **Done** where the follow-up or item can be completed from a row (same undo as FR-52-06) | F | 5 | Must |
| FR-52-14 | **Check-in**: the attitude scale shows a word under each number (1 Low, 2 Flat, 3 Steady, 4 Good, 5 Great); the note saves on its own when typed without a score, with "Saved" shown | E, P | 10 | Must |
| FR-52-15 | **Habits**: 44 px tick target; current streak and the last seven days as dots (done / not done, with text for screen readers); archive moves to **⋯ → Archive** with "Archive {name}? Its history is kept." and Undo | P | 10 | Must |
| FR-52-16 | **Empty day**: when nothing is due or late: "Nothing is due today." plus the next due item ("Next due: {title}, {date}") with **Start it early** (status In progress), and a link to the plan. When the plan is empty, a link to create the first dream | U | 8 | Must |
| FR-52-17 | **New day**: when the page becomes visible again and the local date has changed, it shows "It is a new day." and loads the new date; check-in, habits and Close the day then save to the new date | P | 14 | Must |
| FR-52-18 | **Close the day**: a block at the end (and a header link after 17:00 local time) opens a short form with the five daily review questions. Answers are prefilled from the day: done today, items moved or started, late items, blocked items, and the first item due tomorrow. Saving creates a Daily review (Reviews page, unchanged); when today's Daily review exists, the block says "Day closed" with **Edit** | U | 13, 15 | Must |
| FR-52-19 | **Tomorrow**: after Close the day, and from a **Tomorrow** link in the header, a read-only list of what is due tomorrow, with Move on each row | U | 13 | Should |
| FR-52-20 | **Calm wording**: late items say "Late since …", never "Failed"; when late items exceed five, a line "Lots of late items? Move the ones that can wait." with a link to Move dates (BRD 49) | P | 10 | Must |
| FR-52-21 | **Phone (below 600 px)**: the summary stays visible at the top while scrolling the day; rows use the full width; the row menu opens as a bottom sheet; the bottom navigation is unchanged | E, F | 8 | Must |
| FR-52-22 | **API**: `GET /api/daily-plan` adds `doneToday` (steps and tasks completed on the date), `nextDue` (first item due after the date), `dailyReviewId` (today's Daily review, if any) and splits `late` from `dueToday`. A new nullable `completed_at` on vision steps (migration; empty for steps completed before V52) lets steps appear in Done today. Row actions use existing status and date endpoints; the I'm blocked dialog uses the existing blocked rule | U | 11, 12 | Must |
| FR-52-23 | **Usability test**: `docs/UX_TEST_TODAY.md`, five tasks on a phone (say what to do first; finish two items and undo one; move a late item to next week; flag an item as blocked and open Get help; close the day), five users before (phase 1) and after (phase 3) | U | 3 | Must |
| FR-52-24 | Docs: `UAT_V52.md`, user guide (Today), API (daily plan), CHANGELOG, `km-review-v52.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-52-01 | Performance | Today loads in under 1 s with 50 due or late items, 3 habits and 20 follow-ups; a tick shows in under 100 ms (before the server answers) |
| NFR-52-02 | Speed of use | The five test tasks of FR-52-23 take under five minutes in total on a phone (BRD 8 NFR-01) |
| NFR-52-03 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Touch targets at least 44 × 44 px; undo snackbars stay until focus leaves them for keyboard and screen-reader users; groups are headed regions; habit dots have text |
| NFR-52-04 | Reliability | Optimistic updates roll back exactly on failure; an undo after the snackbar closes is not possible and is not offered |
| NFR-52-05 | Privacy | Today shows the user's own data only; coach comments follow D-6; Hide for today is stored on the device, not on the server; admins never see plan data (D-23-3) |
| NFR-52-06 | Security | New and changed endpoints are user-scoped (404 otherwise) and in the access sweep |
| NFR-52-07 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-52-01 – Know what to do first** (Morning planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-52-01 | 4 items due today, 2 late, 1 done, a coach comment and the weekly review due | I open Today on a phone | The summary "4 to do · 2 late · 1 done" is first; two notice lines follow; the Late group starts on the first screen |
| AC-52-02 | 5 notices | I open Today | Three lines show with "2 more" |
| AC-52-03 | The weekly review notice | I choose Hide for today | It is gone until tomorrow on this device |

**US-52-02 – Finish safely** (Busy doer)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-52-04 | A task due today | I tick it | The tick shows at once; it moves to Done today; "Done: {title}. Undo" shows; the summary updates; the page does not reload |
| AC-52-05 | That snackbar | I choose Undo | The task returns to Due today with its earlier status and progress |
| AC-52-06 | The network fails | I tick a task | The row returns to unticked with the message and Try again under it |
| AC-52-07 | A row | I double-tap the tick box | One request is sent |

**US-52-03 – Deal with late work** (Behind on the plan)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-52-08 | A task late since 1 Dec | I look at its row (Khmer) | "Late since" with the date in Khmer |
| AC-52-09 | That task | I choose ⋯ → Move to… → Next week | Its due date is next Monday; it leaves Today; "Moved to {date}. Undo" shows |
| AC-52-10 | A task | I choose I'm blocked, pick Partner and type a reason | It is saved as Blocked with the reason; Get help opens with Partner chosen |
| AC-52-11 | I'm blocked without a reason | I try to save | The dialog asks for the reason; nothing is saved |

**US-52-04 – Close the day** (Evening reviewer)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-52-12 | 3 done today, 1 blocked, 2 late | I open Close the day | The five questions are prefilled with those items; I can edit any answer |
| AC-52-13 | I save | – | A Daily review dated today appears on Reviews; Today says "Day closed" with Edit; Tomorrow shows what is due tomorrow |

**US-52-05 – Small comforts** (All)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-52-14 | Today left open from 23:50 | I return at 00:10 | "It is a new day." and the new date's items |
| AC-52-15 | A habit | I choose ⋯ → Archive and confirm | It is archived with Undo; its history is kept |
| AC-52-16 | Nothing due | I open Today | "Nothing is due today." with the next due item and Start it early |
| AC-52-17 | AI on | I choose Help me choose and pick a suggestion | That item's drawer opens |
| AC-52-18 | A 360 px screen | I scroll Today | The summary stays at the top; no sideways scroll; the row menu is a bottom sheet |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-52-6).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test users who say correctly what to do first within 10 seconds of opening Today | Usability test | 5 of 5 |
| KPI-02 | Time for the five test tasks on a phone | Usability test | Under 5 minutes for 4 of 5 users |
| KPI-03 | Test users who make a mistake they cannot undo | Usability test | 0 |
| KPI-04 | System Usability Scale (SUS) for Today | Usability test | 75 or more |
| KPI-05 | Steps and tasks late more than 14 days, per active user | Database counts | 30% fewer than the baseline after 8 weeks |
| KPI-06 | Daily reviews saved per active user per week | Database counts | Double the baseline after 8 weeks |
| KPI-07 | V52 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users use Today as described in §1.2 |
| A-02 | Tasks already record when they were completed; steps gain a nullable `completed_at` (not backfilled) |
| A-03 | Existing status and date endpoints can return the updated item so Today can update one row |

### 12.2 Constraints

- Due rule, status rules, progress, AI allowance and consent, coach access unchanged (BR-52-02).
- Undo restores the earlier state through the normal endpoints; no hidden history table.
- No book text in the interface.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 41 record detail drawer, BRD 39 Get help, BRD 42 / 48 follow-ups, BRD 49 Move dates (built) |
| DEP-02 | Five test participants and a design reviewer, phases 1 and 3 |
| DEP-03 | Khmer reviewer, including the five attitude words and relative dates |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Move makes it easy to keep pushing work back | Medium | Medium | A moved step that goes late again still shows in Steps that keep slipping (AI-FR-11); Close the day lists what was moved |
| R-02 | Hiding notices hides something important | Low | Medium | Hide for today only; notices return the next day |
| R-03 | Optimistic ticks show "done" for work the server refuses (e.g. a step with open tasks) | Medium | Low | Rollback with the server's reason on the row (FR-52-06) |
| R-04 | Close the day feels like a chore | Medium | Low | Prefilled, optional, five questions; no reminders added |
| R-05 | Steps completed before V52 never show in Done today | High | Low | Only affects the first day; stated in the CHANGELOG |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-52-1 | Who is the named product owner? | Needed before sign-off |
| Q-52-2 | Should Today become the home page after sign-in instead of the Dashboard? | No for V52; decide after the phase 3 test |
| Q-52-3 | Should users pin up to three items as "Focus" for the day (BRD 8 BR-13, laser-accurate priorities)? | Not in V52 (§7.6); ask in the usability test |
| Q-52-4 | Should Hide for today be stored on the server so it follows the user across devices? | No, device only |
| Q-52-5 | Are the five attitude words right in English and Khmer? | Khmer reviewer to confirm |
| Q-52-6 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |
| Q-52-7 | Should Close the day show after 17:00 or at a time the user sets? | 17:00 local, no setting |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's page (FR-52-23); day summary, page order, Notices, groups, rows, empty day, calm wording (FR-52-01 to 05, 12, 16, 20); API fields and step `completed_at` migration (FR-52-22) | Baseline, then a page that shows what to do first |
| 2 | Done with undo, row menu, I'm blocked, row errors, update only what changed (FR-52-06 to 10); Help me choose, Also today, check-in, habits (FR-52-11, 13 to 15) | Acting on each item, quickly and safely |
| 3 | New day, Close the day, Tomorrow (FR-52-17 to 19); phone (FR-52-21); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-52-23, 24) | Finishing the day, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
