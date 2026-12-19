# BRD detail – V55: Today, part two: plan the day, see what is in motion, and keep going (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V55 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | After BRD 52, Today shows clearly what is **due** and lets the user finish, move or flag it. Five needs are still not met:<br>- **Work in motion is invisible.** Today lists only items due today or late. A task **In progress** and due Friday, a step **Waiting** on a mentor, or a task **Blocked** until next week does not appear at all, so Today is not the place to see "what am I working on".<br>- **No way to choose the day's focus.** BRD 8 (BR-13) asks participants to plan each day by priority. Today orders items by priority but the user cannot say "these three are what I will do today". BRD 52 left this open (Q-52-3).<br>- **No sense of whether the day fits.** Steps and tasks carry estimated hours and the user has told VMS their hours a week, yet Today never adds them up. A day with nine hours of due work looks the same as a day with one.<br>- **Capturing a to-do means leaving Today.** A new task needs a step, so the user must open the plan, find the step and add the task, then come back.<br>- **Daily work is cut off from the dream.** Rows show the dream's title, never why it matters; there is no weekly picture of progress; every block shows to everyone whether they use it or not; and the app opens on the Dashboard, not on Today.<br>V55 fixes these in three phases: **see everything in motion** (in progress, waiting, stuck, coming up), **plan the day** (Plan my day, Focus, day load, quick add), then **make it yours** (why line, week strip, customise, start on Today, phone, accessibility, close-out). |

## 2. Project Background

### Register of problem statements from the source BRDs

12 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Your day · **What happens (after BRD 52):** Items **In progress** but due later never appear; the user loses sight of what they started · **Quality hurt:** E, U | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-02` | **Where:** Your day · **What happens (after BRD 52):** Items **Waiting** that are due show as work to do, with no word on who or what they wait for; waiting items not yet due do not show · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-03` | **Where:** Your day · **What happens (after BRD 52):** Items **Blocked** that are due show among work to do; their blocker and help status are not shown; blocked items not yet due do not show · **Quality hurt:** E, U | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-04` | **Where:** Your day · **What happens (after BRD 52):** Nothing shows what is due in the next few days, so nothing invites starting early (BRD 52 offers it only on an empty day) · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-05` | **Where:** Planning · **What happens (after BRD 52):** No way to pick the few items that matter most today (BRD 8 BR-13; Q-52-3) · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-06` | **Where:** Load · **What happens (after BRD 52):** Estimated hours and hours a week exist but Today never compares them; overload is invisible until the evening · **Quality hurt:** P, U | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-07` | **Where:** Capture · **What happens (after BRD 52):** Adding a to-do for today needs the plan page, a step, and the task form · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-08` | **Where:** Meaning · **What happens (after BRD 52):** Rows show the dream's title, never its "why it matters"; daily work feels like a to-do list, not a dream · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-09` | **Where:** Week · **What happens (after BRD 52):** No picture of the week: items done per day, days closed (BRD 52 Close the day) · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-10` | **Where:** Fit · **What happens (after BRD 52):** Check-in, Habits and Also today show to every user, used or not · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-11` | **Where:** Start · **What happens (after BRD 52):** Signing in opens the Dashboard (`/`); Today is the first sidebar link and in the bottom navigation, but a daily user still makes the same extra tap every time · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |
| `P-12` | **Where:** Morning · **What happens (after BRD 52):** BRD 52 gives the day an end (Close the day) but no start: no moment to look at the day and decide · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026, with BRD 52 built) | Addressed by V55 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Sign in · **After BRD 52:** Dashboard · **Future state (V55):** Dashboard by default; **Start on Today** in Customise Today makes `/` open Today<br>**Moment:** First open of the day · **After BRD 52:** Summary, Notices, Your day · **Future state (V55):** A one-line invitation "Plan your day · 1 minute" with **Plan my day** and **Not today** (until a Focus is set or the user declines)<br>**Moment:** Plan my day · **After BRD 52:** – · **Future state (V55):** A three-part sheet: (1) the day at a glance (late, due today, waiting, stuck counts); (2) **Pick up to 3 to focus on** from late, due today, in progress and coming up, most important first; (3) **Does it fit?** load vs hours, with Move for the rest. **Start my day** saves<br>**Moment:** Your day groups · **After BRD 52:** Late, Due today, Done today · **Future state (V55):** **Focus** (up to 3, in the user's order) · **Stuck** · **Late** · **Due today** · **Waiting on others** · **In progress** (folded) · **Coming up** (next 7 days, folded) · **Done today**. Each item appears in one group only<br>**Moment:** Waiting · **After BRD 52:** A due row like any other · **Future state (V55):** In **Waiting on others**: the next action or note, the related follow-up date (BRD 42) and **Follow up** / **Still waiting → Move**; not counted as to do<br>**Moment:** Stuck · **After BRD 52:** A due row like any other · **Future state (V55):** In **Stuck**: the blocker reason, the obstacle's helpers status (BRD 38) and **Get help** / **Unblock** (back to In progress); not counted as to do<br>**Moment:** In progress · **After BRD 52:** Not shown unless due · **Future state (V55):** Folded group with count; rows show "Started {date}" and progress %<br>**Moment:** Coming up · **After BRD 52:** Not shown (unless empty day) · **Future state (V55):** Folded group: items due in the next 7 days with **Start early**<br>**Moment:** Load · **After BRD 52:** Nothing · **Future state (V55):** Under the summary: "About {h} h planned today · you have about {d} h a day" with a calm bar; over the limit: "More than you have today." with **Move some**<br>**Moment:** Capture · **After BRD 52:** Leave Today · **Future state (V55):** **Add to today**: title, step (recent and searchable), optional hours; creates a task due today, owner Me, priority Medium; can be made a Focus item<br>**Moment:** Meaning · **After BRD 52:** Dream title · **Future state (V55):** Focus rows show "For {dream}: {why it matters}" (first line, up to 120 characters)<br>**Moment:** Week · **After BRD 52:** Nothing · **Future state (V55):** **This week** strip: Mon to Sun, each day with items done and a mark when the day was closed; "This week: {n} done · {n} days closed". No breaking streak<br>**Moment:** Shape · **After BRD 52:** Every block for everyone · **Future state (V55):** **Customise Today** (⋯ menu): show or hide Check-in, Habits, Also today, This week, Why line; Start on Today; stored for the user, all devices |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Hour-by-hour time blocks; calendar sync · **Why it was deleted:** A calendar product of its own (also deleted in BRD 52) · **Can come back if:** Users ask to plan hours<br>**Candidate:** AI plans the day for me · **Why it was deleted:** Choosing is the point of BR-13; Help me choose already suggests · **Can come back if:** Users ask for a one-tap plan<br>**Candidate:** A streak that breaks · **Why it was deleted:** Punishes missed days; the week strip shows effort without loss · **Can come back if:** –<br>**Candidate:** An inbox of tasks with no step · **Why it was deleted:** Breaks the plan hierarchy (CLAUDE.md rule 4) · **Can come back if:** –<br>**Candidate:** More than three Focus items · **Why it was deleted:** Three keeps focus; the rest of the day is still listed · **Can come back if:** Test users find three too few<br>**Candidate:** Show the full "why" text · **Why it was deleted:** Long text crowds rows; one line reminds · **Can come back if:** Users ask to read more (they can open the dream)<br>**Reversed from BRD 52:** "A separate Top 3 for today" was deleted there as a daily chore. V55 brings it back as an **optional** part of Plan my day, because BRD 8 BR-13 asks for daily priority planning and Q-52-3 asked to check it. Today works the same without it. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | Today shows everything the user is working on · **Measured by:** Test question (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | Planning the day takes under one minute · **Measured by:** Test time (KPI-02) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | Users choose a focus and finish it · **Measured by:** Database counts (KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | Days are planned within the hours the user has · **Measured by:** Database counts (KPI-06) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-05` | Today feels achievable and meaningful · **Measured by:** SUS (KPI-04) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Test users who can say everything they are working on, waiting for and stuck on · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Time to plan the day with three Focus items · **Source:** Usability test · **Proposed target:** Under 1 minute for 4 of 5 users | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Time to capture a to-do under a given step · **Source:** Usability test · **Proposed target:** Under 20 seconds for 4 of 5 users | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | System Usability Scale (SUS) for Today · **Source:** Usability test · **Proposed target:** 80 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | Share of active days with a Focus set; share of Focus items finished that day · **Source:** Database counts · **Proposed target:** 40% of active days; 60% of Focus items, after 8 weeks | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Days where planned hours exceed the daily share by more than 50% · **Source:** Database counts · **Proposed target:** 30% fewer than the first two weeks after release | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V55 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are proposals (Q-55-7). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - New groups on Today: **Focus**, **Stuck**, **Waiting on others**, **In progress**, **Coming up**.<br>- **Plan my day**: a short morning flow to choose up to three Focus items and check the day's load.<br>- **Day load** from estimated hours and hours a week.<br>- **Add to today**: quick capture of a task under a chosen step.<br>- **Why line** from the dream, **This week** strip, **Customise Today**, **Start on Today**.<br>- `GET /api/daily-plan` (new groups and load), a daily focus store, two user preferences.<br>- Phone layout, accessibility, English and Khmer wording. |
| 4. Scope › 4.2 Out of scope | Removed under step 2 (see §7.6):<br>- Hour-by-hour time blocks and calendar sync.<br>- AI that plans the whole day without the user (Help me choose, BRD 52, stays the AI entry).<br>- Points, badges, levels, or a streak that "breaks".<br>- A free-floating inbox of tasks with no step (a task must belong to a step, CLAUDE.md rule 4).<br>- More than three Focus items.<br>Unchanged: everything BRD 52 defines; what counts as due; status rules (a blocked task needs a reason); progress; AI allowance and consent; coach rules (D-6); D-23-3. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

7 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | Users use Today as described in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | BRD 52 is built (groups, row menu, undo, Move, Close the day, Tomorrow) | 12.1 Assumptions | Assumption recorded |
| `A-03` | Estimated hours are filled on enough items for the load to help; unestimated items are counted, not guessed | 12.1 Assumptions | Assumption recorded |
| `A-04` | Hours a week (BRD 11) is the right source for the daily share | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | BRD 52 built; BRD 38 helpers, BRD 39 Get help, BRD 42 follow-ups (built) | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Five test participants and a design reviewer, phases 1 and 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Khmer reviewer | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

22 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-55-01` | **In progress**: steps and tasks with status In Progress that are not due today or late, folded with "{n} in progress"; rows show "Started {date}" (task `startedAt` where known) and progress % · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-02` | **Coming up**: not-started items due in the next 7 days, folded with "{n} coming up this week"; row action **Start early** (status In progress, with Undo) · **Serves:** U · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-03` | **One group per item**, first match wins: Focus → Stuck (Blocked) → Waiting on others (Waiting) → Late → Due today → In progress → Coming up. Done today unchanged (BRD 52). Late or due items in Stuck or Waiting keep their "Late since" mark · **Serves:** E · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-04` | **Stuck**: Blocked items due within 7 days or late; each row shows the blocker reason, the linked obstacle's helpers status ("2 helpers · 1 asked") and **Get help** (BRD 39) and **Unblock** (status In progress, with Undo). Not counted as to do in the summary; the summary adds "· {n} stuck" · **Serves:** E, U · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-05` | **Waiting on others**: Waiting items due within 7 days or late; each row shows the next action text, the earliest open follow-up date for that item (BRD 42), **Follow up** (opens the follow-up or the partner message) and **Still waiting → Move**. Not counted as to do; the summary adds "· {n} waiting" · **Serves:** E · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-06` | **Plan my day**: on the first visit of a day, a one-line invitation with **Plan my day** and **Not today** (hides it for the day). The sheet shows (1) the day at a glance, (2) **Pick up to 3** from late, due today, in progress and coming up, sorted by lateness then priority, with yesterday's unfinished Focus items ticked first (BR-55-13), (3) **Does it fit?** (FR-55-08). **Start my day** saves the Focus; the sheet can be reopened from the Focus header ("Change") · **Serves:** U, F · **BR:** 9, 13 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-07` | **Focus group**: up to three items for the date, in the user's order, at the top of Your day with a "{n} of {m} done" line; finishing all shows "Focus done. Anything else is a bonus." Focus never changes priority, status or dates (BR-55-04). Items finished, moved or archived leave Focus · **Serves:** U, P · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-08` | **Day load**: sum of estimated hours of Focus, Late and Due today items (not Stuck or Waiting) against the daily share of hours a week (hours ÷ working days, Q-55-3). Shows "About {h} h planned today · you have about {d} h a day" and "{n} items without an estimate". When over: "More than you have today." with **Move some**, which lists the non-Focus items lowest priority first, each with Move to Tomorrow / Next week (BRD 52 Move, with Undo). With no hours a week set: "Set your hours a week to see if the day fits" with a link (BRD 11 setting) · **Serves:** P, U · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-09` | **Add to today**: a button in the Your day header opens a short form: title (required), **Step** (the five most recently used steps first, then search by title or code; required, CLAUDE.md rule 4), estimated hours (optional), **Add to my focus** (when fewer than three). Creates a task due today, owner Me, priority Medium, status Not Started, through the existing task API and its rules · **Serves:** F · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-10` | **Why line**: Focus rows show "For {dream}: {first line of why it matters}" up to 120 characters, with the dream link; nothing shows when the dream has no why. Can be hidden in Customise Today · **Serves:** P · **BR:** 8 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-55-11` | **This week strip**: Monday to Sunday (week start per user locale, Q-55-4), each day with the count of items done and a mark when a Daily review exists (BRD 52 Close the day); "This week: {n} done · {n} days closed". Past days are tappable to see that day's done list. No streak, no red for empty days · **Serves:** P · **Priority:** Should | 8. Functional requirements | Built |
| `FR-55-12` | **Customise Today** (⋯ in the page header): switches for Check-in, Habits, Also today, This week, Why line, and **Start on Today**. Stored as user preferences on the server (all devices). Hidden blocks keep their data; a hidden habit still keeps its history · **Serves:** F · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-13` | **Start on Today**: when on, `/` after sign-in opens Today; the Dashboard stays in the sidebar. Default off (answers Q-52-2 as a user choice) · **Serves:** F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-14` | **API**: `GET /api/daily-plan` adds `focus`, `stuck`, `waiting`, `inProgress`, `comingUp` (each item once per FR-55-03, with blocker reason, helpers status, next action, follow-up date, started date as relevant), `load` (planned hours, unestimated count, daily hours) and `week` (done per day, closed days). New `PUT /api/daily-plan/{date}/focus` with up to three item references. New table `daily_focus` (user, date, kind, item id, position). User preferences gain `today_hidden_blocks` and `start_on_today` (migration). All user-scoped · **Serves:** U · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-15` | **Phone (below 600 px)**: Plan my day as a full-screen sheet with one part per screen and a sticky **Next** / **Start my day**; folded groups as accordions; Add to today as a bottom sheet with the step search on top · **Serves:** E, F · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-16` | **Usability test**: `docs/UX_TEST_TODAY_2.md`, five tasks on a phone (plan the day with three focus items; say what you are waiting for and on whom; capture a to-do under a given step; move work off an overloaded day; hide Habits and make Today the start page), five users before (phase 1) and after (phase 3) · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-55-17` | Docs: `UAT_V55.md`, user guide (Today), API (daily plan, focus), CHANGELOG, `km-review-v55.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-55-01` | See everything in motion (Juggler) | 10. User stories and acceptance criteria | Built |
| `US-55-02` | Plan the day (Morning planner) | US-55-01 – See everything in motion | Built |
| `US-55-03` | A day that fits (Over-committer) | US-55-02 – Plan the day | Built |
| `US-55-04` | Capture quickly (On-the-go capturer) | US-55-03 – A day that fits | Built |
| `US-55-05` | Make it mine (Minimalist, Needs a reason) | US-55-04 – Capture quickly | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

13 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-55-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about the user | 7.1 Step 1 – Question every requirement | Built |
| `BR-55-02` | No change alters status rules, progress, what counts as due, AI rules, coach rules or D-23-3 · **Requested by:** Product owner · **Why:** Trust in the plan | 7.1 Step 1 – Question every requirement | Built |
| `BR-55-03` | Today (as left by BRD 52) is tested with five users before V55 ships, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-55-04` | Focus is a choice for one day; it never changes an item's priority, status or dates · **Requested by:** Product owner · **Why:** Focus stays light | 7.1 Step 1 – Question every requirement | Built |
| `BR-55-05` | Waiting and blocked items leave the to-do count; they are not work the user can do now · **Requested by:** Planner · **Why:** P-02, P-03 | 7.2 Step 2 – Delete | Built |
| `BR-55-06` | Blocks a user does not use can be hidden · **Requested by:** Planner · **Why:** P-10 | 7.2 Step 2 – Delete | Built |
| `BR-55-07` | Each item appears once, in the first group that fits (§8 FR-55-03) · **Requested by:** Design reviewer · **Why:** Avoid duplicates as groups grow | 7.3 Step 3 – Simplify | Built |
| `BR-55-08` | Long groups (In progress, Coming up) are folded with a count · **Requested by:** Design reviewer · **Why:** Keep the day calm | 7.3 Step 3 – Simplify | Built |
| `BR-55-09` | Plan my day takes under one minute · **Requested by:** Planner · **Why:** P-05, P-12 | 7.4 Step 4 – Accelerate | Built |
| `BR-55-10` | A to-do can be captured from Today in under 20 seconds · **Requested by:** Planner · **Why:** P-07 | 7.4 Step 4 – Accelerate | Built |
| `BR-55-11` | Today can be the first page after sign-in · **Requested by:** Planner · **Why:** P-11 | 7.4 Step 4 – Accelerate | Built |
| `BR-55-12` | The day's load is computed from estimates and hours a week, with no new input · **Requested by:** Planner · **Why:** P-06 | 7.5 Step 5 – Automate | Built |
| `BR-55-13` | Unfinished Focus items are offered again the next morning · **Requested by:** Planner · **Why:** Continuity | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the Today UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-55-01` | **Area:** Performance · **Requirement:** Today with 50 due or late, 30 in progress, 20 coming up, 10 waiting and 10 stuck loads in under 1 s; Plan my day opens in under 300 ms from loaded data; step search answers in under 300 ms | 9. Non-functional requirements | Built |
| `NFR-55-02` | **Area:** Speed of use · **Requirement:** Plan my day under 1 minute; Add to today under 20 seconds, on a phone (FR-55-16) | 9. Non-functional requirements | Built |
| `NFR-55-03` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Groups are headed regions; folded groups use disclosure buttons; Focus order changes are announced; the load bar has text; the week strip has text per day | 9. Non-functional requirements | Built |
| `NFR-55-04` | **Area:** Privacy · **Requirement:** Focus, load and week data are the user's own; coaches see none of it unless already shared under D-6 (no new sharing); admins never see plan data (D-23-3); nothing new is sent to AI | 9. Non-functional requirements | Built |
| `NFR-55-05` | **Area:** Security · **Requirement:** New and changed endpoints are user-scoped (404 otherwise) and in the access sweep; a focus can only reference the user's own items | 9. Non-functional requirements | Built |
| `NFR-55-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

19 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-55-01` | **Given:** A task In Progress due Friday · **When:** I open Today on Monday · **Then:** It is under In progress (folded, "1 in progress") with its start date and % | US-55-01 – See everything in motion | Built; UAT result not recorded |
| `AC-55-02` | **Given:** A step Waiting, due tomorrow, with a follow-up on Wednesday · **When:** I open Today · **Then:** It is under Waiting on others with its next action and "Follow up Wed"; the summary says "· 1 waiting" and it is not in the to-do count | US-55-01 – See everything in motion | Built; UAT result not recorded |
| `AC-55-03` | **Given:** A task Blocked and late, its obstacle with 2 helpers, 1 asked · **When:** I open Today · **Then:** It is under Stuck with "Late since", the reason, "2 helpers · 1 asked", Get help and Unblock | US-55-01 – See everything in motion | Built; UAT result not recorded |
| `AC-55-04` | **Given:** A task due in 3 days, not started · **When:** I open Coming up and choose Start early · **Then:** It moves to In progress with Undo | US-55-01 – See everything in motion | Built; UAT result not recorded |
| `AC-55-05` | **Given:** A task both Focus and late · **When:** I look at Your day · **Then:** It shows once, in Focus, with its Late mark | US-55-01 – See everything in motion | Built; UAT result not recorded |
| `AC-55-06` | **Given:** First visit today · **When:** I open Today · **Then:** "Plan your day · 1 minute" with Plan my day and Not today | US-55-02 – Plan the day | Built; UAT result not recorded |
| `AC-55-07` | **Given:** Yesterday's Focus had one unfinished item · **When:** I open Plan my day · **Then:** That item is ticked first; I can untick it | US-55-02 – Plan the day | Built; UAT result not recorded |
| `AC-55-08` | **Given:** I pick three items and choose Start my day · **Then:** Focus shows them in my order with "0 of 3 done"; their priority and dates are unchanged | US-55-02 – Plan the day | Built; UAT result not recorded |
| `AC-55-09` | **Given:** I try to pick a fourth · **Then:** It cannot be ticked; a line says up to three | US-55-02 – Plan the day | Built; UAT result not recorded |
| `AC-55-10` | **Given:** All three Focus items done · **Then:** "Focus done. Anything else is a bonus." | US-55-02 – Plan the day | Built; UAT result not recorded |
| `AC-55-11` | **Given:** Hours a week 15 (5 working days), 7 h of estimated work due today · **When:** I open Today · **Then:** "About 7 h planned today · you have about 3 h a day" and More than you have today with Move some | US-55-03 – A day that fits | Built; UAT result not recorded |
| `AC-55-12` | **Given:** Move some · **When:** I move two low-priority items to tomorrow · **Then:** The load updates; each move has Undo; Focus items were not offered | US-55-03 – A day that fits | Built; UAT result not recorded |
| `AC-55-13` | **Given:** No hours a week set · **When:** I open Today · **Then:** "Set your hours a week to see if the day fits" with a link | US-55-03 – A day that fits | Built; UAT result not recorded |
| `AC-55-14` | **Given:** I choose Add to today · **When:** I type a title, pick a recent step and Add to my focus · **Then:** A task due today, owner Me, Medium, is created under that step and shows in Focus | US-55-04 – Capture quickly | Built; UAT result not recorded |
| `AC-55-15` | **Given:** No step chosen · **When:** I try to add · **Then:** The form asks for a step; nothing is created | US-55-04 – Capture quickly | Built; UAT result not recorded |
| `AC-55-16` | **Given:** I hide Habits and turn on Start on Today · **When:** I sign in on another device · **Then:** Today opens first and Habits is hidden | US-55-05 – Make it mine | Built; UAT result not recorded |
| `AC-55-17` | **Given:** A Focus item whose dream has a why · **When:** I look at it · **Then:** "For {dream}: {why}" on one line, up to 120 characters | US-55-05 – Make it mine | Built; UAT result not recorded |
| `AC-55-18` | **Given:** Four items done Monday, Daily review saved Tuesday · **When:** I look at This week · **Then:** Monday shows 4; Tuesday shows the closed mark; no red on empty days | US-55-05 – Make it mine | Built; UAT result not recorded |
| `AC-55-19` | **Given:** A 360 px screen · **When:** I use Plan my day and Add to today · **Then:** Full-screen sheet with sticky buttons; bottom sheet for Add; no sideways scroll | US-55-05 – Make it mine | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 13, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – **Today** page user experience, part two<br>**Item:** Version · **Value:** 55.0.0 – Draft<br>**Item:** Date · **Value:** 13 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-55-1)<br>**Item:** Parent documents · **Value:** [BRD 52](VMS_BRD_V52.0.0.md) (Today part one: day summary, Notices, Late / Due today / Done today, done with undo, row menu, I'm blocked, Close the day, Tomorrow), BRD 8 (BR-13 daily priority planning, FR-12, FR-67, FR-70, NFR-01), BRD 11 (hours a week, plan capacity, PB-FR-16), BRD 39 (Get help), BRD 42 / 48 (follow-ups), BRD 26 (interface preferences), BRD 23 (D-23-3)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 55.0.0 · **Change:** First draft. BRD 52 made Today clear, quick and forgiving for the work that is **due**. V55 covers what part one left out: choosing the day's focus in the morning, seeing work already **in motion** (in progress, waiting, stuck, coming up), whether the day **fits** the hours the user has, a quick way to **capture** a new to-do, a link from daily work back to **why** the dream matters, a gentle **week** picture, and letting each person **shape** Today (hide blocks, start on Today). It answers BRD 52's Q-52-2 and Q-52-3. It changes no status rule, progress formula, AI rule, coach rule or privacy rule · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has when they use Today: how easy it is, how efficient and enjoyable it feels, and whether it actually helps them move their dreams forward every day. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Does the user see everything they are working on, not only what is due? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How long does it take to plan the day, capture a to-do, or start something early? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does the day feel achievable and connected to something that matters to the user? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Does Today help the user choose the right few things and finish them? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data exists. This BRD rests on:<br>- **A heuristic review as built** (13 Dec 2026) of what BRD 52 does not change: `DailyPlanService.java` and the `findDueForDailyPlan` queries (only items due on or before the date), the status values (Not Started, In Progress, Waiting, Blocked, Completed, Paused), `estimatedHours` on steps and tasks, the user's `planHoursPerWeek` (BRD 11), the dream's `whyImportant`, and the navigation (`/` opens the Dashboard; Today is the first sidebar link and in the bottom navigation).<br>- **BRD 52 is assumed built first.** V55 uses its groups, row menu, undo, Close the day and Tomorrow, and does not repeat them.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-55-7).<br>Assumption A-01: as in BRD 52, the main user opens Today once or twice a day, mostly on a phone. They also have 2 to 6 items in progress that are not yet due, and sometimes wait on other people. |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Usability test on Today after BRD 52 (FR-55-16); In progress, Coming up, one group per item, Stuck, Waiting on others (FR-55-01 to 05); API groups (FR-55-14, part) · **Why this order:** Baseline, then see everything in motion<br>**Phase:** 2 · **Content:** Plan my day, Focus with `daily_focus` (FR-55-06, 07); day load and Move some (FR-55-08); Add to today (FR-55-09) · **Why this order:** Plan the day<br>**Phase:** 3 · **Content:** Why line, This week (FR-55-10, 11); Customise Today and Start on Today with preferences migration (FR-55-12, 13); phone (FR-55-15); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-55-16, 17) · **Why this order:** Make it yours, then measure and release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Today grows long again with seven groups · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** In progress and Coming up folded; empty groups hidden; Customise Today | 12.4 Risks | Risk recorded in V55 |
| `R-02` | Plan my day feels like a chore · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Optional, one minute, Not today hides it; Today works without a Focus | 12.4 Risks | Risk recorded in V55 |
| `R-03` | Load numbers mislead when few items have estimates · **Likelihood:** High · **Impact:** Low · **Mitigation:** Show "{n} items without an estimate"; never block anything on load | 12.4 Risks | Risk recorded in V55 |
| `R-04` | Start on Today hides the Dashboard from users who relied on it · **Likelihood:** Low · **Impact:** Low · **Mitigation:** Off by default; Dashboard stays in the sidebar | 12.4 Risks | Risk recorded in V55 |
| `R-05` | Add to today creates tasks under the wrong step · **Likelihood:** Low · **Impact:** Low · **Mitigation:** Recent steps first with dream and goal shown; task can be moved later in the drawer | 12.4 Risks | Risk recorded in V55 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Status rules, progress, what counts as due and AI rules unchanged (BR-55-02); Focus never changes an item (BR-55-04).<br>- A new task always belongs to a step (CLAUDE.md rule 4).<br>- No book text in the interface. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope; answers Q-52-2 and Q-52-3 here · **Named person:** To be named (Q-55-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Morning planner** · **Goal:** Decide the day in a minute · **What V55 gives them:** Plan my day: three Focus picks and a load check<br>**Persona:** **Juggler** · **Goal:** See everything started, waiting or stuck · **What V55 gives them:** In progress, Waiting on others, Stuck groups<br>**Persona:** **Over-committer** · **Goal:** Stop planning ten hours into a three-hour day · **What V55 gives them:** Day load with Move some<br>**Persona:** **On-the-go capturer** · **Goal:** Note a to-do in seconds · **What V55 gives them:** Add to today<br>**Persona:** **Needs a reason** · **Goal:** Remember why the work matters · **What V55 gives them:** Why line on Focus items<br>**Persona:** **Minimalist** · **Goal:** See only what they use · **What V55 gives them:** Customise Today; Start on Today |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

7 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-55-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-55-2` | Is reversing BRD 52's deletion of a Top 3 (as optional Focus) acceptable? · **Proposed answer:** Yes (answers Q-52-3) | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-55-3` | How many working days divide hours a week for the daily share? · **Proposed answer:** 5 by default; a setting later if asked | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-55-4` | Should the week start on Monday for everyone, or follow the language? · **Proposed answer:** Monday for both English and Khmer | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-55-5` | Should Stuck and Waiting show items due further than 7 days away? · **Proposed answer:** No; they are on the Tasks board and Obstacles | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-55-6` | Should Start on Today be on by default for new users? · **Proposed answer:** No for V55; decide after KPI-05 | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-55-7` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
