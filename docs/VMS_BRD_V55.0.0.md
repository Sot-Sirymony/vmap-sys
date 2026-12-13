# BRD – Today, part two: plan the day, see what is in motion, and keep going (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Today** page user experience, part two |
| Version | 55.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-55-1) |
| Parent documents | [BRD 52](VMS_BRD_V52.0.0.md) (Today part one: day summary, Notices, Late / Due today / Done today, done with undo, row menu, I'm blocked, Close the day, Tomorrow), BRD 8 (BR-13 daily priority planning, FR-12, FR-67, FR-70, NFR-01), BRD 11 (hours a week, plan capacity, PB-FR-16), BRD 39 (Get help), BRD 42 / 48 (follow-ups), BRD 26 (interface preferences), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 55.0.0 | First draft. BRD 52 made Today clear, quick and forgiving for the work that is **due**. V55 covers what part one left out: choosing the day's focus in the morning, seeing work already **in motion** (in progress, waiting, stuck, coming up), whether the day **fits** the hours the user has, a quick way to **capture** a new to-do, a link from daily work back to **why** the dream matters, a gentle **week** picture, and letting each person **shape** Today (hide blocks, start on Today). It answers BRD 52's Q-52-2 and Q-52-3. It changes no status rule, progress formula, AI rule, coach rule or privacy rule | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has when they use Today: how easy it is, how efficient and
enjoyable it feels, and whether it actually helps them move their dreams forward every day. Each requirement names the
quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user see everything they are working on, not only what is due? | E |
| **Efficient** | How long does it take to plan the day, capture a to-do, or start something early? | F |
| **Pleasant** | Does the day feel achievable and connected to something that matters to the user? | P |
| **Useful** | Does Today help the user choose the right few things and finish them? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026) of what BRD 52 does not change: `DailyPlanService.java` and the
  `findDueForDailyPlan` queries (only items due on or before the date), the status values (Not Started, In Progress,
  Waiting, Blocked, Completed, Paused), `estimatedHours` on steps and tasks, the user's `planHoursPerWeek` (BRD 11), the
  dream's `whyImportant`, and the navigation (`/` opens the Dashboard; Today is the first sidebar link and in the bottom navigation).
- **BRD 52 is assumed built first.** V55 uses its groups, row menu, undo, Close the day and Tomorrow, and does not
  repeat them.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-55-7).

Assumption A-01: as in BRD 52, the main user opens Today once or twice a day, mostly on a phone. They also have 2 to 6
items in progress that are not yet due, and sometimes wait on other people.

---

## 2. Executive summary

After BRD 52, Today shows clearly what is **due** and lets the user finish, move or flag it. Five needs are still not
met:

- **Work in motion is invisible.** Today lists only items due today or late. A task **In progress** and due Friday, a
  step **Waiting** on a mentor, or a task **Blocked** until next week does not appear at all, so Today is not the place
  to see "what am I working on".
- **No way to choose the day's focus.** BRD 8 (BR-13) asks participants to plan each day by priority. Today orders
  items by priority but the user cannot say "these three are what I will do today". BRD 52 left this open (Q-52-3).
- **No sense of whether the day fits.** Steps and tasks carry estimated hours and the user has told VMS their hours a
  week, yet Today never adds them up. A day with nine hours of due work looks the same as a day with one.
- **Capturing a to-do means leaving Today.** A new task needs a step, so the user must open the plan, find the step and
  add the task, then come back.
- **Daily work is cut off from the dream.** Rows show the dream's title, never why it matters; there is no weekly
  picture of progress; every block shows to everyone whether they use it or not; and the app opens on the Dashboard,
  not on Today.

V55 fixes these in three phases: **see everything in motion** (in progress, waiting, stuck, coming up), **plan the
day** (Plan my day, Focus, day load, quick add), then **make it yours** (why line, week strip, customise, start on
Today, phone, accessibility, close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built)

| ID | Where | What happens (after BRD 52) | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Your day | Items **In progress** but due later never appear; the user loses sight of what they started | E, U |
| P-02 | Your day | Items **Waiting** that are due show as work to do, with no word on who or what they wait for; waiting items not yet due do not show | E |
| P-03 | Your day | Items **Blocked** that are due show among work to do; their blocker and help status are not shown; blocked items not yet due do not show | E, U |
| P-04 | Your day | Nothing shows what is due in the next few days, so nothing invites starting early (BRD 52 offers it only on an empty day) | U |
| P-05 | Planning | No way to pick the few items that matter most today (BRD 8 BR-13; Q-52-3) | U |
| P-06 | Load | Estimated hours and hours a week exist but Today never compares them; overload is invisible until the evening | P, U |
| P-07 | Capture | Adding a to-do for today needs the plan page, a step, and the task form | F |
| P-08 | Meaning | Rows show the dream's title, never its "why it matters"; daily work feels like a to-do list, not a dream | P |
| P-09 | Week | No picture of the week: items done per day, days closed (BRD 52 Close the day) | P |
| P-10 | Fit | Check-in, Habits and Also today show to every user, used or not | F |
| P-11 | Start | Signing in opens the Dashboard (`/`); Today is the first sidebar link and in the bottom navigation, but a daily user still makes the same extra tap every time | F |
| P-12 | Morning | BRD 52 gives the day an end (Close the day) but no start: no moment to look at the day and decide | U |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Today shows everything the user is working on | Test question (KPI-01) |
| OBJ-02 | Planning the day takes under one minute | Test time (KPI-02) |
| OBJ-03 | Users choose a focus and finish it | Database counts (KPI-05) |
| OBJ-04 | Days are planned within the hours the user has | Database counts (KPI-06) |
| OBJ-05 | Today feels achievable and meaningful | SUS (KPI-04) |

---

## 4. Scope

### 4.1 In scope

- New groups on Today: **Focus**, **Stuck**, **Waiting on others**, **In progress**, **Coming up**.
- **Plan my day**: a short morning flow to choose up to three Focus items and check the day's load.
- **Day load** from estimated hours and hours a week.
- **Add to today**: quick capture of a task under a chosen step.
- **Why line** from the dream, **This week** strip, **Customise Today**, **Start on Today**.
- `GET /api/daily-plan` (new groups and load), a daily focus store, two user preferences.
- Phone layout, accessibility, English and Khmer wording.

### 4.2 Out of scope

Removed under step 2 (see §7.6):

- Hour-by-hour time blocks and calendar sync.
- AI that plans the whole day without the user (Help me choose, BRD 52, stays the AI entry).
- Points, badges, levels, or a streak that "breaks".
- A free-floating inbox of tasks with no step (a task must belong to a step, CLAUDE.md rule 4).
- More than three Focus items.

Unchanged: everything BRD 52 defines; what counts as due; status rules (a blocked task needs a reason); progress; AI
allowance and consent; coach rules (D-6); D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope; answers Q-52-2 and Q-52-3 here | To be named (Q-55-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V55 gives them |
| --- | --- | --- |
| **Morning planner** | Decide the day in a minute | Plan my day: three Focus picks and a load check |
| **Juggler** | See everything started, waiting or stuck | In progress, Waiting on others, Stuck groups |
| **Over-committer** | Stop planning ten hours into a three-hour day | Day load with Move some |
| **On-the-go capturer** | Note a to-do in seconds | Add to today |
| **Needs a reason** | Remember why the work matters | Why line on Focus items |
| **Minimalist** | See only what they use | Customise Today; Start on Today |

---

## 6. Current-state vs future-state journey

| Moment | After BRD 52 | Future state (V55) |
| --- | --- | --- |
| Sign in | Dashboard | Dashboard by default; **Start on Today** in Customise Today makes `/` open Today |
| First open of the day | Summary, Notices, Your day | A one-line invitation "Plan your day · 1 minute" with **Plan my day** and **Not today** (until a Focus is set or the user declines) |
| Plan my day | – | A three-part sheet: (1) the day at a glance (late, due today, waiting, stuck counts); (2) **Pick up to 3 to focus on** from late, due today, in progress and coming up, most important first; (3) **Does it fit?** load vs hours, with Move for the rest. **Start my day** saves |
| Your day groups | Late, Due today, Done today | **Focus** (up to 3, in the user's order) · **Stuck** · **Late** · **Due today** · **Waiting on others** · **In progress** (folded) · **Coming up** (next 7 days, folded) · **Done today**. Each item appears in one group only |
| Waiting | A due row like any other | In **Waiting on others**: the next action or note, the related follow-up date (BRD 42) and **Follow up** / **Still waiting → Move**; not counted as to do |
| Stuck | A due row like any other | In **Stuck**: the blocker reason, the obstacle's helpers status (BRD 38) and **Get help** / **Unblock** (back to In progress); not counted as to do |
| In progress | Not shown unless due | Folded group with count; rows show "Started {date}" and progress % |
| Coming up | Not shown (unless empty day) | Folded group: items due in the next 7 days with **Start early** |
| Load | Nothing | Under the summary: "About {h} h planned today · you have about {d} h a day" with a calm bar; over the limit: "More than you have today." with **Move some** |
| Capture | Leave Today | **Add to today**: title, step (recent and searchable), optional hours; creates a task due today, owner Me, priority Medium; can be made a Focus item |
| Meaning | Dream title | Focus rows show "For {dream}: {why it matters}" (first line, up to 120 characters) |
| Week | Nothing | **This week** strip: Mon to Sun, each day with items done and a mark when the day was closed; "This week: {n} done · {n} days closed". No breaking streak |
| Shape | Every block for everyone | **Customise Today** (⋯ menu): show or hide Check-in, Habits, Also today, This week, Why line; Start on Today; stored for the user, all devices |

---

## 7. Business requirements

The five-step method is applied to the Today UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-55-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-55-02 | No change alters status rules, progress, what counts as due, AI rules, coach rules or D-23-3 | Product owner | Trust in the plan |
| BR-55-03 | Today (as left by BRD 52) is tested with five users before V55 ships, and again after | Design reviewer | Measure first |
| BR-55-04 | Focus is a choice for one day; it never changes an item's priority, status or dates | Product owner | Focus stays light |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-55-05 | Waiting and blocked items leave the to-do count; they are not work the user can do now | Planner | P-02, P-03 |
| BR-55-06 | Blocks a user does not use can be hidden | Planner | P-10 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-55-07 | Each item appears once, in the first group that fits (§8 FR-55-03) | Design reviewer | Avoid duplicates as groups grow |
| BR-55-08 | Long groups (In progress, Coming up) are folded with a count | Design reviewer | Keep the day calm |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-55-09 | Plan my day takes under one minute | Planner | P-05, P-12 |
| BR-55-10 | A to-do can be captured from Today in under 20 seconds | Planner | P-07 |
| BR-55-11 | Today can be the first page after sign-in | Planner | P-11 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-55-12 | The day's load is computed from estimates and hours a week, with no new input | Planner | P-06 |
| BR-55-13 | Unfinished Focus items are offered again the next morning | Planner | Continuity |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Hour-by-hour time blocks; calendar sync | A calendar product of its own (also deleted in BRD 52) | Users ask to plan hours |
| AI plans the day for me | Choosing is the point of BR-13; Help me choose already suggests | Users ask for a one-tap plan |
| A streak that breaks | Punishes missed days; the week strip shows effort without loss | – |
| An inbox of tasks with no step | Breaks the plan hierarchy (CLAUDE.md rule 4) | – |
| More than three Focus items | Three keeps focus; the rest of the day is still listed | Test users find three too few |
| Show the full "why" text | Long text crowds rows; one line reminds | Users ask to read more (they can open the dream) |

**Reversed from BRD 52:** "A separate Top 3 for today" was deleted there as a daily chore. V55 brings it back as an
**optional** part of Plan my day, because BRD 8 BR-13 asks for daily priority planning and Q-52-3 asked to check it.
Today works the same without it.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-55-01 | **In progress**: steps and tasks with status In Progress that are not due today or late, folded with "{n} in progress"; rows show "Started {date}" (task `startedAt` where known) and progress % | E | 8 | Must |
| FR-55-02 | **Coming up**: not-started items due in the next 7 days, folded with "{n} coming up this week"; row action **Start early** (status In progress, with Undo) | U | 8 | Must |
| FR-55-03 | **One group per item**, first match wins: Focus → Stuck (Blocked) → Waiting on others (Waiting) → Late → Due today → In progress → Coming up. Done today unchanged (BRD 52). Late or due items in Stuck or Waiting keep their "Late since" mark | E | 7 | Must |
| FR-55-04 | **Stuck**: Blocked items due within 7 days or late; each row shows the blocker reason, the linked obstacle's helpers status ("2 helpers · 1 asked") and **Get help** (BRD 39) and **Unblock** (status In progress, with Undo). Not counted as to do in the summary; the summary adds "· {n} stuck" | E, U | 5 | Must |
| FR-55-05 | **Waiting on others**: Waiting items due within 7 days or late; each row shows the next action text, the earliest open follow-up date for that item (BRD 42), **Follow up** (opens the follow-up or the partner message) and **Still waiting → Move**. Not counted as to do; the summary adds "· {n} waiting" | E | 5 | Must |
| FR-55-06 | **Plan my day**: on the first visit of a day, a one-line invitation with **Plan my day** and **Not today** (hides it for the day). The sheet shows (1) the day at a glance, (2) **Pick up to 3** from late, due today, in progress and coming up, sorted by lateness then priority, with yesterday's unfinished Focus items ticked first (BR-55-13), (3) **Does it fit?** (FR-55-08). **Start my day** saves the Focus; the sheet can be reopened from the Focus header ("Change") | U, F | 9, 13 | Must |
| FR-55-07 | **Focus group**: up to three items for the date, in the user's order, at the top of Your day with a "{n} of {m} done" line; finishing all shows "Focus done. Anything else is a bonus." Focus never changes priority, status or dates (BR-55-04). Items finished, moved or archived leave Focus | U, P | 4 | Must |
| FR-55-08 | **Day load**: sum of estimated hours of Focus, Late and Due today items (not Stuck or Waiting) against the daily share of hours a week (hours ÷ working days, Q-55-3). Shows "About {h} h planned today · you have about {d} h a day" and "{n} items without an estimate". When over: "More than you have today." with **Move some**, which lists the non-Focus items lowest priority first, each with Move to Tomorrow / Next week (BRD 52 Move, with Undo). With no hours a week set: "Set your hours a week to see if the day fits" with a link (BRD 11 setting) | P, U | 12 | Must |
| FR-55-09 | **Add to today**: a button in the Your day header opens a short form: title (required), **Step** (the five most recently used steps first, then search by title or code; required, CLAUDE.md rule 4), estimated hours (optional), **Add to my focus** (when fewer than three). Creates a task due today, owner Me, priority Medium, status Not Started, through the existing task API and its rules | F | 10 | Must |
| FR-55-10 | **Why line**: Focus rows show "For {dream}: {first line of why it matters}" up to 120 characters, with the dream link; nothing shows when the dream has no why. Can be hidden in Customise Today | P | 8 | Should |
| FR-55-11 | **This week strip**: Monday to Sunday (week start per user locale, Q-55-4), each day with the count of items done and a mark when a Daily review exists (BRD 52 Close the day); "This week: {n} done · {n} days closed". Past days are tappable to see that day's done list. No streak, no red for empty days | P | – | Should |
| FR-55-12 | **Customise Today** (⋯ in the page header): switches for Check-in, Habits, Also today, This week, Why line, and **Start on Today**. Stored as user preferences on the server (all devices). Hidden blocks keep their data; a hidden habit still keeps its history | F | 6 | Must |
| FR-55-13 | **Start on Today**: when on, `/` after sign-in opens Today; the Dashboard stays in the sidebar. Default off (answers Q-52-2 as a user choice) | F | 11 | Must |
| FR-55-14 | **API**: `GET /api/daily-plan` adds `focus`, `stuck`, `waiting`, `inProgress`, `comingUp` (each item once per FR-55-03, with blocker reason, helpers status, next action, follow-up date, started date as relevant), `load` (planned hours, unestimated count, daily hours) and `week` (done per day, closed days). New `PUT /api/daily-plan/{date}/focus` with up to three item references. New table `daily_focus` (user, date, kind, item id, position). User preferences gain `today_hidden_blocks` and `start_on_today` (migration). All user-scoped | U | 12 | Must |
| FR-55-15 | **Phone (below 600 px)**: Plan my day as a full-screen sheet with one part per screen and a sticky **Next** / **Start my day**; folded groups as accordions; Add to today as a bottom sheet with the step search on top | E, F | 9 | Must |
| FR-55-16 | **Usability test**: `docs/UX_TEST_TODAY_2.md`, five tasks on a phone (plan the day with three focus items; say what you are waiting for and on whom; capture a to-do under a given step; move work off an overloaded day; hide Habits and make Today the start page), five users before (phase 1) and after (phase 3) | U | 3 | Must |
| FR-55-17 | Docs: `UAT_V55.md`, user guide (Today), API (daily plan, focus), CHANGELOG, `km-review-v55.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-55-01 | Performance | Today with 50 due or late, 30 in progress, 20 coming up, 10 waiting and 10 stuck loads in under 1 s; Plan my day opens in under 300 ms from loaded data; step search answers in under 300 ms |
| NFR-55-02 | Speed of use | Plan my day under 1 minute; Add to today under 20 seconds, on a phone (FR-55-16) |
| NFR-55-03 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Groups are headed regions; folded groups use disclosure buttons; Focus order changes are announced; the load bar has text; the week strip has text per day |
| NFR-55-04 | Privacy | Focus, load and week data are the user's own; coaches see none of it unless already shared under D-6 (no new sharing); admins never see plan data (D-23-3); nothing new is sent to AI |
| NFR-55-05 | Security | New and changed endpoints are user-scoped (404 otherwise) and in the access sweep; a focus can only reference the user's own items |
| NFR-55-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-55-01 – See everything in motion** (Juggler)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-55-01 | A task In Progress due Friday | I open Today on Monday | It is under In progress (folded, "1 in progress") with its start date and % |
| AC-55-02 | A step Waiting, due tomorrow, with a follow-up on Wednesday | I open Today | It is under Waiting on others with its next action and "Follow up Wed"; the summary says "· 1 waiting" and it is not in the to-do count |
| AC-55-03 | A task Blocked and late, its obstacle with 2 helpers, 1 asked | I open Today | It is under Stuck with "Late since", the reason, "2 helpers · 1 asked", Get help and Unblock |
| AC-55-04 | A task due in 3 days, not started | I open Coming up and choose Start early | It moves to In progress with Undo |
| AC-55-05 | A task both Focus and late | I look at Your day | It shows once, in Focus, with its Late mark |

**US-55-02 – Plan the day** (Morning planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-55-06 | First visit today | I open Today | "Plan your day · 1 minute" with Plan my day and Not today |
| AC-55-07 | Yesterday's Focus had one unfinished item | I open Plan my day | That item is ticked first; I can untick it |
| AC-55-08 | I pick three items and choose Start my day | – | Focus shows them in my order with "0 of 3 done"; their priority and dates are unchanged |
| AC-55-09 | I try to pick a fourth | – | It cannot be ticked; a line says up to three |
| AC-55-10 | All three Focus items done | – | "Focus done. Anything else is a bonus." |

**US-55-03 – A day that fits** (Over-committer)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-55-11 | Hours a week 15 (5 working days), 7 h of estimated work due today | I open Today | "About 7 h planned today · you have about 3 h a day" and More than you have today with Move some |
| AC-55-12 | Move some | I move two low-priority items to tomorrow | The load updates; each move has Undo; Focus items were not offered |
| AC-55-13 | No hours a week set | I open Today | "Set your hours a week to see if the day fits" with a link |

**US-55-04 – Capture quickly** (On-the-go capturer)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-55-14 | I choose Add to today | I type a title, pick a recent step and Add to my focus | A task due today, owner Me, Medium, is created under that step and shows in Focus |
| AC-55-15 | No step chosen | I try to add | The form asks for a step; nothing is created |

**US-55-05 – Make it mine** (Minimalist, Needs a reason)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-55-16 | I hide Habits and turn on Start on Today | I sign in on another device | Today opens first and Habits is hidden |
| AC-55-17 | A Focus item whose dream has a why | I look at it | "For {dream}: {why}" on one line, up to 120 characters |
| AC-55-18 | Four items done Monday, Daily review saved Tuesday | I look at This week | Monday shows 4; Tuesday shows the closed mark; no red on empty days |
| AC-55-19 | A 360 px screen | I use Plan my day and Add to today | Full-screen sheet with sticky buttons; bottom sheet for Add; no sideways scroll |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-55-7).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test users who can say everything they are working on, waiting for and stuck on | Usability test | 5 of 5 |
| KPI-02 | Time to plan the day with three Focus items | Usability test | Under 1 minute for 4 of 5 users |
| KPI-03 | Time to capture a to-do under a given step | Usability test | Under 20 seconds for 4 of 5 users |
| KPI-04 | System Usability Scale (SUS) for Today | Usability test | 80 or more |
| KPI-05 | Share of active days with a Focus set; share of Focus items finished that day | Database counts | 40% of active days; 60% of Focus items, after 8 weeks |
| KPI-06 | Days where planned hours exceed the daily share by more than 50% | Database counts | 30% fewer than the first two weeks after release |
| KPI-07 | V55 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users use Today as described in §1.2 |
| A-02 | BRD 52 is built (groups, row menu, undo, Move, Close the day, Tomorrow) |
| A-03 | Estimated hours are filled on enough items for the load to help; unestimated items are counted, not guessed |
| A-04 | Hours a week (BRD 11) is the right source for the daily share |

### 12.2 Constraints

- Status rules, progress, what counts as due and AI rules unchanged (BR-55-02); Focus never changes an item (BR-55-04).
- A new task always belongs to a step (CLAUDE.md rule 4).
- No book text in the interface.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 52 built; BRD 38 helpers, BRD 39 Get help, BRD 42 follow-ups (built) |
| DEP-02 | Five test participants and a design reviewer, phases 1 and 3 |
| DEP-03 | Khmer reviewer |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Today grows long again with seven groups | Medium | Medium | In progress and Coming up folded; empty groups hidden; Customise Today |
| R-02 | Plan my day feels like a chore | Medium | Low | Optional, one minute, Not today hides it; Today works without a Focus |
| R-03 | Load numbers mislead when few items have estimates | High | Low | Show "{n} items without an estimate"; never block anything on load |
| R-04 | Start on Today hides the Dashboard from users who relied on it | Low | Low | Off by default; Dashboard stays in the sidebar |
| R-05 | Add to today creates tasks under the wrong step | Low | Low | Recent steps first with dream and goal shown; task can be moved later in the drawer |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-55-1 | Who is the named product owner? | Needed before sign-off |
| Q-55-2 | Is reversing BRD 52's deletion of a Top 3 (as optional Focus) acceptable? | Yes (answers Q-52-3) |
| Q-55-3 | How many working days divide hours a week for the daily share? | 5 by default; a setting later if asked |
| Q-55-4 | Should the week start on Monday for everyone, or follow the language? | Monday for both English and Khmer |
| Q-55-5 | Should Stuck and Waiting show items due further than 7 days away? | No; they are on the Tasks board and Obstacles |
| Q-55-6 | Should Start on Today be on by default for new users? | No for V55; decide after KPI-05 |
| Q-55-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on Today after BRD 52 (FR-55-16); In progress, Coming up, one group per item, Stuck, Waiting on others (FR-55-01 to 05); API groups (FR-55-14, part) | Baseline, then see everything in motion |
| 2 | Plan my day, Focus with `daily_focus` (FR-55-06, 07); day load and Move some (FR-55-08); Add to today (FR-55-09) | Plan the day |
| 3 | Why line, This week (FR-55-10, 11); Customise Today and Start on Today with preferences migration (FR-55-12, 13); phone (FR-55-15); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-55-16, 17) | Make it yours, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
