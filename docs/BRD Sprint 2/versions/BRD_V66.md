# BRD detail – V66: Personal growth system: fill the gaps, keep everything (V66)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V66 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | The system already covers most of the dream-conversion and mentoring side of the combined BRD: dreams, goals, ordered steps, tasks, partners, a communication builder, a six-chain check, 15 locked modules, reviews and a dashboard. It has **nothing** of the wisdom side (Proverbs, verses, character, relationships) and lacks several tools and rules (profile assessment, setbacks, criticism, passion, chain plans, backup paths, launch stage, task diligence).<br>V66 adds these as **9 new pages and 10 extended pages**, 15 database migrations that only add tables and columns, and a regrouped sidebar. Users keep every record and every tool they use today. |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state | **Area:** Daily wisdom · **Today:** None · **After V66:** Daily Log: Proverbs chapter by date, verse of the day, action, top dream step, minutes, evening reflection, streak<br>**Area:** Dream · **Today:** Many active dreams · **After V66:** Same, plus one marked *current dream*<br>**Area:** Goals · **Today:** Measure and date · **After V66:** Plus a life area<br>**Area:** Steps · **Today:** Order, status, dates · **After V66:** Plus backup path, switch trigger, active path, planned week; "Add a backup path" flag<br>**Area:** Tasks · **Today:** Board; daily focus of 3 · **After V66:** Plus scores on the daily 3 and task diligence %<br>**Area:** Know yourself · **Today:** Chain quick check, Work Style, Strengths · **After V66:** Plus Profile Assessment and full chain check<br>**Area:** Modules · **Today:** 15, locked by completion rule · **After V66:** Plus an action step that also unlocks the next<br>**Area:** Gaps and partners · **Today:** Strengths and Gaps per dream; Partners · **After V66:** Plus gaps per goal with a source, "Source needed" flag, BRD partner stages<br>**Area:** Requests · **Today:** Communication builder · **After V66:** Plus their loss, my proof, result<br>**Area:** Setbacks, criticism, character, relationships, passion · **Today:** None (fears only) · **After V66:** Five new logs<br>**Area:** Reviews · **Today:** Free-text forms · **After V66:** Plus generated weekly and monthly summaries<br>**Area:** Dashboard · **Today:** Plan counts and progress · **After V66:** Plus launch stage and the three framework panels |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

1 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BO-66-1` | No loss of data or features · **Target:** 0 records removed or changed by the V66 migrations; 0 current pages removed · **Measured by:** Migration review; route test | 3. Business objectives | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 3. Business objectives | The objectives are BO-1 to BO-8 of the combined BRD, unchanged. V66 adds one of its own: |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - Every combined-BRD requirement marked Missing, Partly done or Conflicts in the gap analysis (section 8).<br>- The sidebar layout requested by the product owner (D-66-9).<br>- Khmer text for every new string (the system is already bilingual; the combined BRD's "English only" is a floor, not a limit). |
| 4. Scope › 4.2 Out of scope | - Removing or merging any current page or feature (D-66-1).<br>- Turning off AI, coaching, cohorts or share links. The combined BRD puts these out of scope for *its* release 1; this system already has them, so they stay as they are (D-66-10).<br>- Writing the final 15-session outline and 18 chain statements: placeholders in original wording ship, marked "pending content review" (D-66-4, D-66-8).<br>- Hosting changes for NFR-04 (uptime) and NFR-09 (backups). |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

51 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GS-FR-01` | Every new table is scoped to its owner; another user's record returns 404 and nothing is shown · **Source:** FR-01 · **Type:** New (rule) · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-02` | Guided setup checklist in Build my plan in the order: profile assessment, chain full check, dream, goals, steps, focus-chain plan; each item links to its page and shows done · **Source:** FR-02 · **Type:** Ext. · **Priority:** Should | 8.1 Shared core | Built |
| `GS-FR-03` | Saving a dream without "why it matters" is refused with a kind message · **Source:** FR-03 · **Type:** Ext. (check) · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-04` | A user marks one dream as current dream; marking another moves the mark; other dreams keep their status · **Source:** BR-06, D-66-3 · **Type:** Ext. · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-05` | Goals have an optional life area (one of the user's Vision Areas); a new goal shows "0 of 0 steps" · **Source:** FR-04, D-66-7 · **Type:** Ext. · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-06` | Steps have backup path, switch trigger, active path (Main or Backup; Backup only when a backup path exists) and planned week (a Monday) · **Source:** FR-05 · **Type:** Ext. · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-07` | A step without a backup path saves and is flagged "Add a backup path" on Steps and in the weekly summary · **Source:** FR-05, BR-07 · **Type:** Ext. · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-08` | Daily Log shows the Proverbs chapter equal to today's day of the month in the user's time zone · **Source:** FR-06, BR-01 · **Type:** New · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-09` | The user saves one verse of the day (reference, own words, life area, why it matters); more verses go to the library only · **Source:** FR-07, BR-03 · **Type:** New · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-10` | Verse Library lists all saved verses, searchable, filtered by life area · **Source:** FR-08 · **Type:** New · **Priority:** Should | 8.1 Shared core | Built |
| `GS-FR-11` | The user writes one action for today from the verse; it shows on the Daily Log plan and in the evening reflection · **Source:** FR-09 · **Type:** New · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-12` | Daily Log suggests the next open step planned for this week (current dream, goal order, step order) as the top dream step; the user may change it, mark it done (which marks the step done) and log minutes · **Source:** FR-10 · **Type:** New · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-13` | Evening reflection shows the verse and action; the user picks Yes, Partly or No and writes a lesson · **Source:** FR-11 · **Type:** New · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-14` | A day is complete when read, captured, planned and reflected are all done; the streak counts complete days in a row (an unfinished today does not break it) · **Source:** BR-02 · **Type:** New · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-15` | Today's top 3 (daily focus) tasks can be scored: right thing (Y/N), quality (1–5), finished (Y/N) · **Source:** FR-12 · **Type:** Ext. · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-16` | Adding a fourth top task opens a dialog that explains the 3-task limit and offers to replace one · **Source:** FR-12, BR-04 · **Type:** Ext. · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-17` | Task diligence % = right-thing tasks finished ÷ right-thing tasks, Monday–Sunday · **Source:** BR-05, D-66-6 · **Type:** New (rule) · **Priority:** Must | 8.1 Shared core | Built |
| `GS-FR-18` | Profile Assessment: 10 statements (1–5); total 40–50 Achiever, 25–39 Pursuer, 10–24 Drifter; retake opens 90 days after the last take; history kept · **Source:** FR-13, BR-10 · **Type:** New · **Priority:** Must | 8.2 Mentoring tools | Built |
| `GS-FR-19` | Each module has one action step; ticking it completes the module and unlocks the next; a locked module points to the pending action step · **Source:** FR-14, BR-12, D-66-8 · **Type:** Ext. · **Priority:** Must | 8.2 Mentoring tools | Built |
| `GS-FR-20` | Strengths and Gaps gains a *By goal* view: gaps per goal with type (Skill or Resource) and source; a gap with no source shows "Source needed" here and in the weekly summary · **Source:** FR-15, BR-13 · **Type:** Ext. · **Priority:** Must | 8.2 Mentoring tools | Built |
| `GS-FR-21` | Partners show the BRD stage (D-66-5); the status list gains *In talks*; each partner shows what they bring and what I offer · **Source:** FR-15, BR-13 · **Type:** Ext. · **Priority:** Must | 8.2 Mentoring tools | Built |
| `GS-FR-22` | Communication builder gains their loss, my proof and result · **Source:** FR-16, D-66-15 · **Type:** Ext. · **Priority:** Should | 8.2 Mentoring tools | Built |
| `GS-FR-23` | Setbacks & Attempts per goal: what happened, result, causes, lesson, next try, status; Complete needs lesson and next try · **Source:** FR-17, BR-14 · **Type:** New · **Priority:** Should | 8.2 Mentoring tools | Built |
| `GS-FR-24` | Full chain check: 18 statements (1–10); chain score = rounded average of its 3; highest is the focus chain; tie goes to the lower chain number; retake opens after 30 days; quick check unchanged · **Source:** FR-18, BR-11, D-66-4 · **Type:** Ext. + New table · **Priority:** Must | 8.3 Dream-conversion tools | Built |
| `GS-FR-25` | Chain Plans: one plan per chain (limiting belief, counter-statement, this week's action, status); the focus chain opens first; linked inner blockers listed · **Source:** FR-19, D-66-14 · **Type:** New · **Priority:** Must | 8.3 Dream-conversion tools | Built |
| `GS-FR-26` | Criticism Log: source, what was said, useful part, change I will make · **Source:** FR-20 · **Type:** New · **Priority:** Should | 8.3 Dream-conversion tools | Built |
| `GS-FR-27` | Passion Check weekly: energy (1–5), why the dream matters; two checks in a row at 2 or lower show a prompt to revisit why the dream matters · **Source:** FR-23, BR-15 · **Type:** New · **Priority:** Should | 8.3 Dream-conversion tools | Built |
| `GS-FR-28` | Character Log: quality practised, situation, what I did, result · **Source:** FR-21 · **Type:** New · **Priority:** Should | 8.4 Wisdom tools | Built |
| `GS-FR-29` | Relationship Log: person, what happened, 4-step checklist (listened first, answered gently, admitted my part, did good to them), Open or Resolved · **Source:** FR-22 · **Type:** New · **Priority:** Should | 8.4 Wisdom tools | Built |
| `GS-FR-30` | Weekly summary on the Weekly Review: days complete, verses, task diligence %, steps done % (BR-08), hours on the dream, sessions done, partner updates, requests, attempts, criticism and character entries, open conflicts and setbacks, engines used (0–5), passion; plus top verse and next week's focus, which open on Sunday for the current week (past weeks are open); the existing form fields are unchanged · **Source:** FR-24, BR-08, BR-16 · **Type:** Ext. · **Priority:** Must | 8.5 Reviews and account | Built |
| `GS-FR-31` | Monthly summary on the Monthly Review: verses by life area, task diligence %, steps done, complete days, retake reminders for both assessments, goal updates · **Source:** FR-25 · **Type:** Ext. · **Priority:** Should | 8.5 Reviews and account | Built |
| `GS-FR-32` | Dashboard gains launch stage (BR-09), this week, three framework panels against targets and charts · **Source:** FR-26 · **Type:** Ext. · **Priority:** Should | 8.5 Reviews and account | Built |
| `GS-FR-33` | Export adds the new tables to the Excel export, and a CSV zip and a PDF of all the user's records · **Source:** FR-27, NFR-07 · **Type:** Ext. · **Priority:** Could | 8.5 Reviews and account | Built |
| `GS-FR-34` | Reminders gain separate morning, evening and weekly review options, off by default · **Source:** FR-28 · **Type:** Ext. · **Priority:** Could | 8.5 Reviews and account | Built |
| `GS-FR-35` | Sidebar as in section 7.3 · **Source:** D-66-9 · **Type:** Ext. · **Priority:** Must | 8.5 Reviews and account | Built |
| `AC-FR-01` | **Given:** User B owns a verse, setback, chain plan … · **When:** User A opens it by id · **Then:** 404; nothing returned (one test per new table) | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-03` | **Given:** "Why it matters" is empty · **When:** Save the dream · **Then:** Refused with the kind message | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-04` | **Given:** A current dream exists · **When:** Add 3 goals with life area and date · **Then:** Saved under the dream, each "0 of 0 steps" | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-05` | **Given:** A step has no backup path · **When:** Save it · **Then:** Saved and listed as "Add a backup path" in the weekly summary | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-06` | **Given:** Today is 16 Dec in the user's time zone · **When:** Open Daily Log · **Then:** Proverbs 16 shown in full | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-07` | **Given:** Reading today's chapter · **When:** Save a verse with a life area · **Then:** Verse of the day, and in the Verse Library | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-09` | **Given:** Today's verse saved · **When:** Write an action · **Then:** Action on today's plan and in the evening reflection | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-10` | **Given:** Steps planned this week · **When:** Open Daily Log · **Then:** Next open step suggested | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-11` | **Given:** Verse and action saved · **When:** Open evening reflection · **Then:** Both shown; Yes/Partly/No and lesson saved | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-12` | **Given:** 3 top tasks today · **When:** Add a fourth · **Then:** Limit explained; replace offered | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-13` | **Given:** New user answers all 10 · **When:** Submit · **Then:** Band shown; retake date +90 days | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-14` | **Given:** Module 3 action step not done · **When:** Open module 4 · **Then:** Locked; points to module 3's action step | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-15` | **Given:** A gap has no source · **When:** Open the weekly summary · **Then:** "Source needed" | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-18` | **Given:** All 18 answered · **When:** Submit · **Then:** 6 scores, focus chain named (tie → lower number), retake +30 days | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-19` | **Given:** Focus chain is chain 2 · **When:** Open Chain Plans · **Then:** Chain 2's plan first | 12. Acceptance criteria (automated tests) | Built |
| `AC-FR-24` | **Given:** It is Sunday · **When:** Open Weekly Review · **Then:** Mon–Sun figures, top verse and focus fields open | 12. Acceptance criteria (automated tests) | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

8 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-01` | **How V66 meets it:** Time zone = new `app_users.time_zone`, filled at migration from `reminder_time_zone`, else the browser's zone on first sign-in | 9. Business rules | Built |
| `BR-05` | **How V66 meets it:** Task diligence % only; the Diligence checklist is a separate measure (D-66-6) | 9. Business rules | Built |
| `BR-06` | **How V66 meets it:** Current dream flag (D-66-3) | 9. Business rules | Built |
| `BR-09` | **How V66 meets it:** Over the current dream's goals; a goal with no steps is not done | 9. Business rules | Built |
| `BR-12` | **How V66 meets it:** Done by action step **or** existing completion rule (D-66-8) | 9. Business rules | Built |
| `BR-13` | **How V66 meets it:** Stages over statuses (D-66-5) | 9. Business rules | Built |
| `BR-16` | **How V66 meets it:** Engines: Productivity = a right-thing task finished; Partnering = a partner status changed; Persuasion = a request saved; Persistence = an attempt logged; Time = minutes on the dream logged. The combined BRD's "seven booster engines" remain an open question; these five are counted | 9. Business rules | Built |
| `BR-66-1` | V66 migrations only add tables, columns, enum values and reference rows. They never delete or overwrite a user's value | 9. Business rules | Built |

### 6.39 Decision register, V1 to V70 (current system only)

16 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-66-1` | **Keep everything; add only what is missing.** No removal, no merge, no data change by migration other than adding rows of reference data and filling new columns with defaults · **Why:** Product owner, 16 Dec 2026 | 5. Decisions | In force |
| `D-66-2` | Scripture is the **World English Bible** (public domain). Proverbs 1–31 load from a seed migration · **Why:** No licence; modern English; R-03 | 5. Decisions | In force |
| `D-66-3` | **Current dream.** A user marks one dream as their *current dream* (new flag). The wisdom and dream-conversion tools (Daily Log, launch stage, weekly summary) read the current dream. Other dreams keep their status and stay fully usable. Migration sets the flag on each user's most recently updated active dream · **Why:** Meets BR-06 without pausing anyone's dreams | 5. Decisions | In force |
| `D-66-4` | **Full chain check beside the quick check.** The Assessment page keeps today's 6-question quick check (1–5). A new *full check* adds 18 statements (3 per current chain, 1–10, high = holds you back) in a new table. The focus chain comes from the latest full check. Statements are original placeholders pending content review · **Why:** FR-18, BR-11 without changing old takes | 5. Decisions | In force |
| `D-66-5` | **Partner stages.** Add one status, `IN_TALKS`. Show the combined BRD's five stages as a view over the statuses: To contact → *Identified*; Contacted → *Contacted*; In talks, Waiting → *In talks*; Agreed, Active, Completed → *Agreed*; Declined → *Declined*. No stored status changes · **Why:** BR-13 without changing data | 5. Decisions | In force |
| `D-66-6` | **Two diligence measures.** The new *task diligence %* (BR-05) is the number on the Dashboard and weekly summary. The 10-question checklist on review forms stays, labelled *Diligence checklist* · **Why:** Keeps BRD 6 history | 5. Decisions | In force |
| `D-66-7` | **Life areas are the user's Vision Areas.** Goals get an optional Vision Area of their own, filled at migration from the dream's area. Verses use the same list · **Why:** FR-04, FR-07 with no new list | 5. Decisions | In force |
| `D-66-8` | **Session Path is the Modules page.** Each module gets one action step (new text field). A module counts as done when its current completion rule is met **or** its action step is ticked; the next module unlocks then (BR-12). Existing completions stay done · **Why:** Nobody is locked out of modules they already opened | 5. Decisions | In force |
| `D-66-9` | **Sidebar.** Dashboard, Weekly Review and Monthly Review at the top; then three collapsible groups (Wisdom-based management, Super-achiever management, Dream conversion system) as the product owner listed; then a fourth collapsible group, **More tools**, with every current page not named in those groups; then Admin, unchanged. The group of the current page stays open · **Why:** Keeps every page one click away | 5. Decisions | In force |
| `D-66-10` | AI, coaching, cohorts and share links stay as they are · **Why:** D-66-1 | 5. Decisions | In force |
| `D-66-11` | **Top-3 tasks** are the existing daily focus list (already max 3). Scores (right thing, quality, finished) are new columns on that list · **Why:** FR-12 on what exists | 5. Decisions | In force |
| `D-66-12` | **Weekly and monthly summaries** are generated and shown on the existing Reviews page above the current Weekly and Monthly forms. The weekly review gets week start, top verse and next week's focus. For the current week the summary completes and the two new fields open on Sunday; the existing form fields stay editable any day, as today · **Why:** FR-24, FR-25, BR-16 | 5. Decisions | In force |
| `D-66-13` | **Passion Check is weekly and new;** the daily attitude check stays · **Why:** FR-23 | 5. Decisions | In force |
| `D-66-14` | **Chain Plans is a new page,** one plan per chain. Inner blockers stay on their own page and private (D-34-11); the plan page lists the user's inner blockers linked to that chain · **Why:** FR-19 | 5. Decisions | In force |
| `D-66-15` | **Requests extend the Communication builder.** It already has who, request and benefit to partner; it gains *what they miss if they say no*, *my proof*, and *result* · **Why:** FR-16 | 5. Decisions | In force |
| `D-66-16` | V58 (Build my plan Goals step) is committed and pushed on its own before V66 work starts · **Why:** Keeps releases separate | 5. Decisions | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Pages › 7.1 New pages (9) | **Page:** Daily Log · **Route:** `/daily-log` · **Menu group:** Wisdom-based management · **Covers:** FR-06, FR-07, FR-09, FR-10, FR-11, BR-01, BR-02, BR-03<br>**Page:** Verse Library · **Route:** `/verses` · **Menu group:** Wisdom-based management · **Covers:** FR-08<br>**Page:** Character Log · **Route:** `/character-log` · **Menu group:** Wisdom-based management · **Covers:** FR-21<br>**Page:** Relationship Log · **Route:** `/relationship-log` · **Menu group:** Wisdom-based management · **Covers:** FR-22<br>**Page:** Profile Assessment · **Route:** `/profile-assessment` · **Menu group:** Super-achiever management · **Covers:** FR-13, BR-10<br>**Page:** Setbacks & Attempts · **Route:** `/setbacks` · **Menu group:** Super-achiever management · **Covers:** FR-17, BR-14<br>**Page:** Chain Plans · **Route:** `/chain-plans` · **Menu group:** Dream conversion system · **Covers:** FR-19<br>**Page:** Criticism Log · **Route:** `/criticism-log` · **Menu group:** Dream conversion system · **Covers:** FR-20<br>**Page:** Passion Check · **Route:** `/passion-check` · **Menu group:** Dream conversion system · **Covers:** FR-23, BR-15 |
| 7. Pages › 7.2 Extended pages (10) | **Menu label:** Dashboard · **Existing page:** `/` · **What V66 adds:** Launch stage (BR-09), this week, three framework panels against targets, charts (FR-26)<br>**Menu label:** Weekly Review · **Existing page:** `/reviews?type=WEEKLY` · **What V66 adds:** Generated Monday–Sunday summary, engines used, flags, top verse, next week's focus, Sunday unlock (FR-24, BR-16)<br>**Menu label:** Monthly Review · **Existing page:** `/reviews?type=MONTHLY` · **What V66 adds:** Generated monthly summary, verses by life area, retake reminders, goal updates (FR-25)<br>**Menu label:** Tasks (diligence) · **Existing page:** `/tasks` · **What V66 adds:** New tab *Today's top 3* with scores; task diligence % (FR-12, BR-04, BR-05)<br>**Menu label:** Session Path · **Existing page:** `/modules` · **What V66 adds:** Action step per module; unlock by action step (FR-14, BR-12)<br>**Menu label:** Gaps & Partners · **Existing page:** `/strengths` · **What V66 adds:** New *By goal* view: gaps per goal with type and source, "Source needed", partners with stages (FR-15, BR-13)<br>**Menu label:** Requests · **Existing page:** `/communication` · **What V66 adds:** Their loss, my proof, result (FR-16)<br>**Menu label:** Dream & Goals · **Existing page:** `/dreams` · **What V66 adds:** Current dream; goal life area; "0 of 0 steps" (FR-03, FR-04, BR-06)<br>**Menu label:** Steps · **Existing page:** `/steps` · **What V66 adds:** Backup path, switch trigger, active path, planned week; flag (FR-05, BR-07, BR-08)<br>**Menu label:** Chain Assessment · **Existing page:** `/assessment` · **What V66 adds:** Full 18-statement check, focus chain, 30-day retake (FR-18, BR-11)<br>Plus small additions to pages in **More tools**: Today gets a Daily Log card; Partners gets the *In talks* status and a stage badge; Goals gets a life area column; Build my plan gets the guided setup order as a checklist (FR-02). |
| 7. Pages › 7.3 Sidebar (D-66-9) | [code] Dashboard ⏎ Weekly Review ⏎ Monthly Review ⏎ ▸ Wisdom-based management ⏎     Daily Log · Tasks (diligence) · Verse Library · Character Log · Relationship Log ⏎ ▸ Super-achiever management ⏎     Profile Assessment · Session Path · Gaps & Partners · Requests · Setbacks & Attempts ⏎ ▸ Dream conversion system ⏎     Dream & Goals · Steps · Chain Assessment · Chain Plans · Criticism Log · Passion Check ⏎ ▸ More tools ⏎     Today · Vision Areas · Vision Map · Plan checklist · Build my plan · Goals · Obstacles · Helpers · ⏎     Partners · Streamline · Insights · Work Style · Journal ⏎ ▸ Admin (by permission, unchanged) ⏎ Account menu, Dream Coach (unchanged)<br>Each group can be collapsed. The group that holds the current page is always open. Open groups are remembered per user on this device, as today (V37). |
| 8. Functional requirements | Priority follows the combined BRD (MoSCoW). "Ext." = extends an existing page; "New" = new page or table. |
| 9. Business rules | The combined BRD's BR-01 to BR-16 apply as written, with these notes:<br>Plus one rule of V66's own: |
| 10. Data changes (migrations) | All additive (BR-66-1). Numbers follow the last migration (V123).<br>**Migration:** V124__proverbs_web.sql · **Change:** Table `proverbs_verses` (chapter, verse, text) + WEB text of Proverbs 1–31<br>**Migration:** V125__user_time_zone.sql · **Change:** `app_users.time_zone`, copied from `reminder_time_zone`<br>**Migration:** V126__dream_current.sql · **Change:** `dreams.is_current` boolean; set on each user's most recently updated active dream; partial unique index (one per user)<br>**Migration:** V127__goal_life_area.sql · **Change:** `goals.vision_area_id` (nullable FK), filled from the dream's vision area<br>**Migration:** V128__step_backup_path.sql · **Change:** `vision_steps.backup_path`, `switch_trigger`, `active_path` (default MAIN), `planned_week`<br>**Migration:** V129__daily_entries.sql · **Change:** Tables `daily_entries` (date, chapter, flags, action, top step, step done, minutes, applied, lesson, routine seconds) and `verses` (reference, own words, vision area, why, of the day, date)<br>**Migration:** V130__daily_focus_scores.sql · **Change:** `daily_focus.right_thing`, `quality`, `finished`<br>**Migration:** V131__profile_assessments.sql · **Change:** Table `profile_assessments` (date, answers JSON, total, band)<br>**Migration:** V132__chain_full_checks.sql · **Change:** Table `chain_full_checks` (date, 18 answers, 6 scores, focus chain)<br>**Migration:** V133__chain_plans.sql · **Change:** Table `chain_plans` (chain key, belief, counter, action, status), unique per user and chain<br>**Migration:** V134__module_action_steps.sql · **Change:** `learning_module_content.action_step` (en, km placeholders); `module_completions.action_done_at`<br>**Migration:** V135__goal_gaps.sql · **Change:** Table `goal_gaps` (goal, type, description, source); `partners.brings`; enum value `IN_TALKS`<br>**Migration:** V136__communication_request_fields.sql · **Change:** `communication_messages.their_loss`, `my_proof`, `result`<br>**Migration:** V137__growth_logs.sql · **Change:** Tables `setback_attempts`, `criticism_entries`, `character_entries`, `relationship_entries`, `passion_checks`<br>**Migration:** V138__review_week_fields.sql · **Change:** `reviews.week_start`, `top_verse_id`, `next_week_focus`; reminder columns for GS-FR-34 |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GS-NFR-01` | New pages load in under 2 s on a 4G profile (Lighthouse check in CI for Daily Log and Dashboard) | 11. Non-functional requirements | Built |
| `GS-NFR-02` | Daily Log stores routine seconds so the median morning + evening time can be measured (NFR-02) | 11. Non-functional requirements | Built |
| `GS-NFR-03` | Reflections, beliefs, conflicts, setbacks and criticism are private (owner only); coaches never see them; no AI reads them (as D-34-12) | 11. Non-functional requirements | Built |
| `GS-NFR-04` | WCAG 2.1 AA: labelled controls, keyboard use, 1–10 and 1–5 scales as labelled button groups | 11. Non-functional requirements | Built |
| `GS-NFR-05` | Works from 360 px wide | 11. Non-functional requirements | Built |
| `GS-NFR-06` | Encouraging tone; all new prompts listed in `docs/km-review-v66.csv` for the content advisor and Khmer reviewer | 11. Non-functional requirements | Built |
| `GS-NFR-07` | Account deletion and export include every new table | 11. Non-functional requirements | Built |

### Source text: non-functional, security and privacy notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Non-functional requirements | NFR-01 to NFR-10 of the combined BRD apply to every new and extended page. Specifically: |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

8 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-66-1` | **Given:** Database with V123 data · **When:** Run V124–V138 · **Then:** Row counts of every existing table unchanged; no existing value changed except new columns | 12. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-66-2` | **Given:** Any current route · **When:** Open it · **Then:** Still renders (route smoke test) | 12. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-66-3` | **Given:** On a Wisdom page · **When:** Try to collapse Wisdom · **Then:** It stays open; other groups toggle | 12. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-66-4` | **Given:** A partner with status Waiting · **When:** Open Gaps & Partners · **Then:** Stage shows "In talks"; stored status still Waiting | 12. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-66-5` | **Given:** A module completed by its old rule · **When:** Open the next module · **Then:** Unlocked | 12. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-66-6` | **Given:** Two passion checks at 2 then 1 · **When:** Open Passion Check · **Then:** Prompt shown | 12. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-66-7` | **Given:** A setback with no lesson · **When:** Mark Complete · **Then:** Refused | 12. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-66-8` | **Given:** Two dreams Active, B marked current · **When:** Mark A current · **Then:** A current, B still Active | 12. Acceptance criteria (automated tests) | Built; UAT result not recorded |

### Source text: acceptance and test notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Acceptance criteria (automated tests) | The combined BRD's 16 Given/When/Then criteria become tests, plus V66's own: |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 16, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – **Personal growth system gaps**<br>**Item:** Version · **Value:** 66.0.0 – Draft<br>**Item:** Date · **Value:** 16 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – Sirymony Sot<br>**Item:** Parent documents · **Value:** [Personal growth system – combined BRD](Personal%20growth%20system%20–%20combined%20BRD.md) (FR-01 to FR-28, BR-01 to BR-16, NFR-01 to NFR-10), [Gap analysis](VMS_BRD_V66_GAP_ANALYSIS.md), BRD 8.1 (Strengths and Gaps), BRD 17 (chains, BL-FR-30), BRD 34 (inner blockers, D-34-11, D-34-12), BRD 37 (sidebar groups), BRD 23 (D-23-3)<br>**Item:** Prototype · **Value:** [docs/prototype-v66/index.html](prototype-v66/index.html) – clickable mock-up of every screen in this BRD<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Content and legal advisor, Khmer reviewer<br>**Version:** 66.0.0 · **Change:** First draft. Makes the system meet the combined personal growth BRD **by adding what is missing only** (D-66-1). Every current page, table, menu item, rule and record stays. Adds the Daily Log with Proverbs by date, Verse Library, task diligence scoring, Character and Relationship logs, Profile Assessment, Setbacks and Attempts, Criticism Log, Passion Check, Chain Plans, the full 18-statement chain check, backup paths on steps, a current dream, launch stages, generated weekly and monthly summaries, and the new sidebar layout · **Author:** BA |
| 1. Document control › 1.1 How this BRD differs from the gap analysis | The gap analysis (16 Dec) proposed merging and removing pages. The product owner chose instead to **keep the current system and fill the gaps** (D-66-1). So in this BRD:<br>- No page, menu item, table, column, enum value or record is removed or merged.<br>- Where the combined BRD describes something the system already has, the existing page is **extended** with the missing fields or views.<br>- Where the combined BRD describes something new, a **new page** is added.<br>- Where the combined BRD conflicts with a current rule, the current rule stays and the BRD rule is **added beside it** (for example two diligence measures, D-66-6), or the BRD rule is met **without changing existing data** (for example the current dream, D-66-3). |
| 13. Implementation phases | **Phase:** 0 · **Content:** Commit and push V58 (D-66-16) · **Requirements:** –<br>**Phase:** 1 – Must · **Content:** Migrations V124–V133, V135; Daily Log, Verse of the day, top-3 scores, current dream, goal life area, step backup paths, profile assessment, full chain check, chain plans, module action steps, gaps by goal and partner stages, weekly summary, sidebar · **Requirements:** GS-FR-01, 03–09, 11–21, 24, 25, 30, 35<br>**Phase:** 2 – Should · **Content:** V134 text, V136, V137; Verse Library, Setbacks, Criticism, Character, Relationship, Passion, monthly summary, dashboard panels, guided setup checklist, request fields · **Requirements:** GS-FR-02, 10, 22, 23, 26–29, 31, 32<br>**Phase:** 3 – Could · **Content:** V138 reminders; CSV and PDF export · **Requirements:** GS-FR-33, 34<br>Each phase ends with `mvn verify` (line ≥ 94%, branch ≥ 75%), the full frontend suite with `--testTimeout=20000`, the build, and the Sonar new-code gate. |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

4 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-66-1` | Keeping everything plus adding 9 pages makes the menu heavy (combined BRD R-02) · **Mitigation:** Collapsible groups; More tools closed by default; guided setup | 14. Risks | Risk recorded in V66 |
| `R-66-2` | Two chain checks and two diligence measures confuse users · **Mitigation:** Clear names ("Quick check" / "Full check"; "Task diligence %" / "Diligence checklist"); help text | 14. Risks | Risk recorded in V66 |
| `R-66-3` | Placeholder session and chain content ships before review · **Mitigation:** "Pending content review" label; content advisor sign-off before public launch | 14. Risks | Risk recorded in V66 |
| `R-66-4` | Faith content does not fit every user · **Mitigation:** Wisdom group can be collapsed; open question Q-66-3 | 14. Risks | Risk recorded in V66 |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

5 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-66-1` | Who writes the final 15 action steps and 18 chain statements? (combined BRD open question 2) | 15. Open questions | Open |
| `Q-66-2` | Seven booster engines vs the five counted in BR-16 | 15. Open questions | Open |
| `Q-66-3` | Should a user be able to hide the Wisdom group entirely in settings? | 15. Open questions | Open |
| `Q-66-4` | Should experienced users skip a locked module? (combined BRD) – V66: no | 15. Open questions | Open |
| `Q-66-5` | Which professional-help links appear on the assessments ("not therapy" constraint)? | 15. Open questions | Open |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Content and legal advisor<br>**Role:** Khmer reviewer |
