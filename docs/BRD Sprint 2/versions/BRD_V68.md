# BRD detail – V68: Super-achiever mentoring: close the remaining gaps (V68)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V68 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | V66 built most of the Super-achiever BRD: the Profile Assessment, module action steps that unlock the next module, goal gaps with "Source needed", partner stages with what each side brings, Setbacks & Attempts, the request (persuasion) fields, the Passion Check, the weekly summary and CSV / PDF export. **Of 16 functional requirements, 7 are met and 9 are partly met. Of 9 business rules, 5 are met, 2 are partly met and 2 conflict on purpose.** The five business objectives cannot be measured yet.<br>What is still missing is mostly about the **week**, **partners** and **gaps**:<br>- **Tasks cannot be planned into a week** (FR-05). Steps have a planned week (V66), tasks do not, so the BRD's weekly completion (BR-04, called **Tasks done %** here) cannot be worked out. The weekly summary shows Steps done % instead.<br>- **Partner stage changes are not recorded.** The weekly summary counts any partner edit, so "the change to Agreed appears in that week's review" (FR-08 AC) is not met, and BO-3 ("a partner at Agreed within 90 days") cannot be measured.<br>- **An action step has no note** (FR-03: "mark it done with a short note").<br>- **A gap's source is free text only**: it cannot point to a partner or helper, and a resource gap has no type (money, time, equipment, contacts, FR-07).<br>- **No "plan your week" reminder** (FR-16). Only the review reminder exists.<br>- **The retake does not show progress.** A user cannot see whether their profile improved since the last take.<br>V68 closes these with **no new page** (This week's plan is a view on Tasks), a few additive migrations, and a Mentoring section on the Growth metrics report from V67. |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Gap analysis | Status: **Met** (built and tested), **Partly** (built, with something missing), **Missing**, or **Conflicts** (built differently on purpose). |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

4 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BO-1` | to BO-5 · **Status:** **Missing** · **Gap:** Not measured; BO-3 needs stage history · **V68:** GM-FR-07, GM-FR-11 ‖ to BO-5 and NFR-02** (20 minutes per session) are not measured. | 2. Executive summary | Target defined; result not recorded |
| `BO-68-1` | Every Super-achiever objective is measurable · **Target:** BO-1 to BO-5 on the Growth metrics report · **Measured by:** The report (GM-FR-11) | 3. Business objectives | Target defined; result not recorded |
| `BO-68-2` | No loss of data or features · **Target:** 0 records removed or changed by V68 migrations · **Measured by:** Migration review, route test | 3. Business objectives | Target defined; result not recorded |
| `BO-68-3` | Planning a week is quick · **Target:** Planning a task into a week takes one tap from the task row or bulk action · **Measured by:** GM-FR-02, usability test | 3. Business objectives | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 3. Business objectives | BO-1 to BO-5 of the Super-achiever BRD apply unchanged. V68 adds: |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Scope › 5.1 In scope | GM-FR-01 to GM-FR-12 (section 7), their migrations (section 9) and Khmer drafts for every new string. The terms and screen rules UX-01 to UX-07 of [V67 section 5.3](VMS_BRD_V67.0.0.md) apply to every requirement here. |
| 5. Scope › 5.2 Out of scope | - Removing or merging anything (D-66-1); limiting users to one dream (D-68-6).<br>- A mentor marketplace or matching with real people (BRD scope; R-03).<br>- Writing the final session content (content advisor, Q-66-1).<br>- Building the Growth metrics report, the Progress chart, the reminder rows or the weekly summary groups. They are V67 (GW-FR-14, GW-FR-12, GW-FR-13, GW-FR-17); V68 only adds to them. |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

12 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GM-FR-01` | **Action step note.** Ticking **I did this action step** shows, under it, **Note (optional)** (up to 1,000 characters) and **Save**. Save completes the module, unlocks the next one and shows the note under the action step. **Edit note** changes it later. Over the limit: "Keep it to 1,000 characters." · **Source:** FR-03 · **Priority:** Must | 7. Functional requirements | Built |
| `GM-FR-02` | **Planned week on tasks** (D-68-1). The task form and the record drawer gain **Planned week (optional)** with four choices: **This week**, **Next week**, **Pick a week…** (a calendar; any day picked saves its Monday) and **Clear**. While empty it shows the hint "Uses the due date: Week of {date}" or, with no due date, "Not planned". Tasks gains three bulk actions: **Plan for this week**, **Plan for next week**, **Clear planned week** · **Source:** FR-05 · **Priority:** Must | 7. Functional requirements | Built |
| `GM-FR-03` | **This week's plan.** Tasks gains a view **This week's plan** beside its other views. It lists the tasks planned for the week (D-68-1), archived tasks left out, grouped by dream and then goal. The header shows "Week of {date}", **‹** and **›** for the previous and next week, a **This week** button (hidden on the current week) and the Tasks done % line (GM-FR-08). Each row: a **Done** tick, title, due date and a chip saying why it is listed: **Planned** or **By due date**. Ticking sets the task to Completed (progress 100 %) with Undo; unticking returns it to the status it had before (In Progress if unknown). Ticking never changes the step or goal status; the existing "all tasks of this step are done – mark the step completed?" suggestion still appears. Empty week: "No tasks planned for this week. Select tasks on Tasks and choose Plan for this week." · **Source:** FR-05 · **Priority:** Must | 7. Functional requirements | Built |
| `GM-FR-04` | **Gap source** (D-68-4). A goal gap's **Source** field has the hint "Who or what can fill this gap?" and three options: **Partner** (pick one), **Helper** (pick one) or **Text** (write it). Existing free-text sources show as Text. With Text chosen and filled, **Add as a new partner** opens the partner form with Name filled from the text and Status *To contact*; saving it makes that partner the source. Cancelling changes nothing · **Source:** FR-06, BR-05 · **Priority:** Must | 7. Functional requirements | Built |
| `GM-FR-05` | **Close a gap.** Each open gap has **Close gap**; a closed gap has **Reopen**. Closed gaps move to a folded **Closed ({n})** list under their goal and leave "Source needed" on Gaps & Partners and in the weekly summary · **Source:** FR-06 · **Priority:** Should | 7. Functional requirements | Built |
| `GM-FR-06` | **Resource type** (D-68-5). Resource gaps gain **Resource type (optional)**, shown as a chip on the gap. Gaps & Partners → By goal gains a **Resource type** filter · **Source:** FR-07 · **Priority:** Should | 7. Functional requirements | Built |
| `GM-FR-07` | **Stage history** (D-68-3). The partner page gains **Stage history**: date and from stage → to stage, newest first. For a partner whose stage has not changed since V68: "No stage changes since {release date}." · **Source:** FR-08 · **Priority:** Must | 7. Functional requirements | Built |
| `GM-FR-08` | **Weekly summary additions** (in the V67 GW-FR-17 groups). **This week** gains **Tasks done %**: "{done} of {planned} · {percent}%" with its help line; with nothing planned: "No tasks planned" (BR-68-2). **Partners and gaps** gains **Stage changes**: each stage change of the week (partner, from → to, date); none: "No stage changes this week." The existing partners edited count stays in the same group · **Source:** FR-12, FR-08 AC · **Priority:** Must | 7. Functional requirements | Built |
| `GM-FR-09` | **Tasks done % on the Dashboard.** The Progress chart (V67 GW-FR-12) gains a Tasks done % line. Until V67 phase 2 ships, the line is added to the existing 8-week chart · **Source:** FR-13 · **Priority:** Should | 7. Functional requirements | Built |
| `GM-FR-10` | **Retake comparison.** After a Profile Assessment retake, the result reads: up a band: "{total} of 50 · {band}. Up from {old band} (+{n})."; same band: "{total} of 50 · {band}. Same band as last time ({+n}, {−n} or no change)."; down a band: "{total} of 50 · {band}. Down from {old band} (−{n}). Scores go up and down; your next take opens on {date}." The first take shows no comparison. History lists each take with date, total and band · **Source:** FR-01, secondary metric · **Priority:** Should | 7. Functional requirements | Built |
| `GM-FR-11` | **Growth metrics → Mentoring** (D-68-8), for the chosen month. **BO-1 Quick start**: users who signed up in the month and created a dream, goal, step and task within 7 days of sign-up ÷ users who signed up in the month at least 7 days before its end. **BO-2 Path finished**: users who signed up 6–7 months before the month's end with all 15 modules done ÷ those users. **BO-3 Partner agreed**: users who signed up 90–120 days before the month's end, and after the V68 release, with a partner reaching the Agreed stage within 90 days of sign-up ÷ those users; a note reads "Users who signed up before {release date} are left out." **BO-4 Weekly tasks done**: the average Tasks done % over user-weeks in the month with at least one task planned. **BO-5 Retention**: shown once under Shared (V67 GW-FR-14). **Session time** (NFR-02): median session minutes (D-68-7). **Profile improves**: retakes in the month with a higher total than the take before ÷ retakes in the month · **Source:** BO-1 to BO-5, NFR-02 · **Priority:** Should | 7. Functional requirements | Built |
| `GM-FR-12` | **Plan your week reminder.** Account settings → Reminders gains the row **Plan your week (Mondays)**, off by default. It is sent on Monday at the Morning hour (V67 GW-FR-13; 08:00 before that ships), at most once (BR-67-7). Subject "Plan your week"; one line "Choose the tasks you will do this week."; a link **Open this week's plan** · **Source:** FR-16 · **Priority:** Could | 7. Functional requirements | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

13 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-03` | Task → step → goal → active dream · **Status:** Met · **Note:** The hierarchy; the summaries read the current dream | 4.2 Business rules | Built |
| `BR-06` | Partner stages · **Status:** Met · **Note:** D-66-5 | 4.2 Business rules | Built |
| `BR-07` | Setback complete needs lesson and next attempt · **Status:** Met | 4.2 Business rules | Built |
| `BR-08` | Two low passion checks → prompt · **Status:** Met | 4.2 Business rules | Built |
| `BR-68-1` | Planned week is always a Monday; any other date is moved to its Monday on save | 8. Business rules | Built |
| `BR-68-2` | Tasks done % is empty ("No tasks planned") when no task is planned for the week; it is never 0 % of 0 | 8. Business rules | Built |
| `BR-68-3` | A status history row is written only when the status changes, never on other edits. It is shown and counted only when the stage changes | 8. Business rules | Built |
| `BR-68-4` | A gap has at most one source: a partner, a helper or text. A linked partner or helper must belong to the same user; otherwise 404 and "We could not find this item." | 8. Business rules | Built |
| `BR-68-5` | Tasks done % counts a task as done when its status is Completed when the figure is read; archived tasks are left out of both counts | 8. Business rules | Built |
| `BR-68-6` | V68 migrations only add tables, columns, enum values, constraints that every existing row meets, and reference rows (as BR-66-1) | 8. Business rules | Built |
| `BR-68-7` | Ticking a task done in This week's plan never changes its step or goal status | 8. Business rules | Built |
| `BR-68-8` | Only open gaps with no source are "Source needed"; closed gaps never are | 8. Business rules | Built |
| `BR-68-9` | The first time a user opens a module is recorded once and never updated. Session time counts only first open to action step, in one sitting (D-68-7) | 8. Business rules | Built |

### 6.39 Decision register, V1 to V70 (current system only)

8 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-68-1` | **Tasks get a planned week** (optional, stored as its Monday), as steps did in V66. A task is **planned for a week** when its planned week is that week, or, with no planned week, its due date falls in that week. The planned week wins over the due date · **Why:** BR-04 works for every existing task with no data change | 6. Decisions (proposed) | In force |
| `D-68-2` | **Tasks done %** (BR-04) = tasks planned for the week that are Completed ÷ tasks planned for the week, archived tasks left out. It sits beside Steps done % and Task diligence %, each with its help line from V67 section 5.3 · **Why:** Three measures, each named and explained once | 6. Decisions (proposed) | In force |
| `D-68-3` | **Stage history.** Every partner status change writes a row (from status, to status, date). Users see it as stages: a row is shown and counted only when the stage changes (Active → Completed is "Agreed" both times and is not shown). Rows start from V68: earlier changes are not rebuilt. The existing "partners edited" count stays · **Why:** FR-08 AC, BO-3; no guessed history; no "Agreed → Agreed" lines | 6. Decisions (proposed) | In force |
| `D-68-4` | **A gap has one source, of one type: a partner, a helper or text.** Choosing a type clears the other types (with Undo). A gap with a source is not "Source needed" (BR-05). A helper may stand for a partner (D-38-2), so allowing both on one gap would only duplicate. A gap can be **closed**; a closed gap leaves "Source needed" · **Why:** FR-06 data; one clear answer to "who fills this gap?" | 6. Decisions (proposed) | In force |
| `D-68-5` | **Resource type** is optional on resource gaps: Money, Time, Equipment, Contacts, Other. Skill gaps do not show it · **Why:** FR-07 | 6. Decisions (proposed) | In force |
| `D-68-6` | BR-01 and BR-02 conflict with D-66-8 and D-66-3. Both V66 decisions stay · **Why:** D-66-1 | 6. Decisions (proposed) | In force |
| `D-68-7` | **Session time** = from the first time a module is opened to its action step being ticked, kept only in one sitting (under 24 hours). Used only on Growth metrics; never shown to the user as a timer · **Why:** NFR-02 without a timer on screen | 6. Decisions (proposed) | In force |
| `D-68-8` | The Mentoring figures follow D-67-4: anonymous figures only, the 10-user floor and the same permission · **Why:** D-23-3 | 6. Decisions (proposed) | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Functional requirements | Each requirement follows the screen rules UX-01 to UX-07 (V67 section 5.3). |
| 9. Data changes (migrations) | All additive (BR-68-6). Numbers follow V67's V140–V144.<br>**Migration:** V145__task_planned_week.sql · **Change:** `task_items.planned_week` (nullable date, always a Monday); index `(user_id, planned_week)`<br>**Migration:** V146__module_action_note.sql · **Change:** `module_completions.action_note` (up to 1,000 characters). As built, the first open goes in a table of its own, `module_opens` (user, `module_number`, `first_opened_at`; one row per user and module), because a completion row exists only once a module is done. Removed with the account and included in the export<br>**Migration:** V147__goal_gap_links.sql · **Change:** `goal_gaps.partner_id`, `helper_id` (nullable FKs, set to null if the partner or helper is deleted), `resource_type` (Money, Time, Equipment, Contacts, Other; kept on resource gaps only), `closed_at`; check that at most one of partner, helper and source text is set (every existing row meets it)<br>**Migration:** V148__partner_status_changes.sql · **Change:** Table `partner_status_changes` (user, partner, from_status, to_status, `changed_at` timestamp). As built, a JPA entity listener on Partner writes the row in the same transaction wherever the status changes (the partner form, quick status, contact log, sent message, follow-up action and its undo). The V68 release date is this migration's install date<br>**Migration:** V149__plan_week_reminder.sql · **Change:** `app_users.reminder_plan_week` default false, and `last_plan_week_reminder_on` so it is sent at most once a day (BR-67-7) |
| 9. Data changes (migrations) › 9.1 Endpoints (as built) | **Endpoint:** `GET /api/v1/tasks/week-plan?weekStart=` · **Purpose:** This week's plan for the week holding `weekStart` (today's week if left out): rows with the reason PLANNED or DUE, Tasks done, planned steps<br>**Endpoint:** `PATCH /api/v1/tasks/planned-week` · **Purpose:** Plans up to 500 tasks for one week (any day saves its Monday); a blank week clears it. Another user's task: 404<br>**Endpoint:** `PUT /api/v1/tasks/{id}` · **Purpose:** `plannedWeek` added: left out keeps the week, blank clears it<br>**Endpoint:** `GET /api/v1/partners/{id}/stage-history` · **Purpose:** Stage changes, newest first, and the date history starts<br>**Endpoint:** `PUT /api/v1/growth/goal-gaps/{id}/closed` · **Purpose:** Closes or reopens a gap<br>**Endpoint:** `PUT /api/v1/modules/{number}/action-step` · **Purpose:** Optional body `{ "note": "…" }`; calling it again edits the note and keeps the date |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

5 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `GM-NFR-01` | This week's plan loads in under 2 s on 4G for 200 tasks (NFR-01) | 10. Non-functional requirements | Built |
| `GM-NFR-02` | Action step notes, gap sources and stage history are private like the rest (GS-NFR-03). A coach of an active cohort sees module completion as today, but not the action step note. Notes are left out of the AI context | 10. Non-functional requirements | Built |
| `GM-NFR-03` | Screen rule UX-07: the week picker, the **‹ ›** arrows and the Done ticks are labelled ("Previous week", "Next week", "Mark {task} done") and keyboard usable | 10. Non-functional requirements | Built |
| `GM-NFR-04` | Account export (JSON, CSV, PDF, Excel) and account deletion include every new column and table (NFR-07) | 10. Non-functional requirements | Built |
| `GM-NFR-05` | Every new string is added to `km.ts` and listed in `docs/km-review-v68.csv` | 10. Non-functional requirements | Built |

### Source text: non-functional, security and privacy notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 4. Gap analysis › 4.3 Objectives, non-functional and other | **Item:** Secondary metric: profile improves on retake · **Status:** **Missing** · **Gap:** – · **V68:** GM-FR-10, GM-FR-11<br>**Item:** Session content (15 sessions, action steps) · **Status:** Content · **Gap:** Placeholder wording pending review (Q-66-1) · **V68:** – |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

32 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-68-01` | **Covers:** GM-FR-01 · **Given:** Module 3 open · **When:** Tick its action step, write "Called two people", Save · **Then:** Saved with the note; module 4 unlocks; the note shows under the action step | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-02` | **Covers:** GM-FR-01 · **Given:** A done action step with a note · **When:** Edit note, Save · **Then:** The new note shows | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-03` | **Covers:** GM-NFR-02 · **Given:** A coach of the user's active cohort · **When:** Opens the user's module 3 · **Then:** Completion shown; no note | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-04` | **Covers:** GM-FR-02, BR-68-1 · **Given:** A task · **When:** Pick a week… and choose a Thursday · **Then:** Stored as that week's Monday; shown as "Week of {Monday}" | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-05` | **Covers:** GM-FR-02 · **Given:** Three tasks selected on Tasks · **When:** Plan for next week · **Then:** All three planned for next Monday | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-06` | **Covers:** GM-FR-02 · **Given:** A task with no planned week, due 23 Dec · **When:** Open the task form · **Then:** Hint "Uses the due date: Week of 21 Dec" | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-07` | **Covers:** GM-FR-03, D-68-1 · **Given:** A task due Wednesday of this week, no planned week · **When:** Open This week's plan · **Then:** Listed with the chip By due date | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-08` | **Covers:** GM-FR-03, D-68-1 · **Given:** A task planned for next week, due this week · **When:** Open This week's plan, then › · **Then:** Not listed this week; listed next week with the chip Planned | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-09` | **Covers:** GM-FR-03, BR-68-7 · **Given:** An In Progress task in This week's plan, the last open task of its step · **When:** Tick Done · **Then:** Task Completed with Undo; step status unchanged; the "mark the step completed?" suggestion appears | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-10` | **Covers:** GM-FR-03 · **Given:** A task ticked Done from In Progress · **When:** Untick · **Then:** Back to In Progress | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-11` | **Covers:** GM-FR-03 · **Given:** No task planned this week · **When:** Open This week's plan · **Then:** "No tasks planned for this week. Select tasks on Tasks and choose Plan for this week." | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-12` | **Covers:** GM-FR-08, D-68-2 · **Given:** 10 tasks planned this week, 7 Completed, 1 archived and Completed · **When:** Open the weekly summary · **Then:** This week shows "7 of 10 · 70%" (the archived task is left out) | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-13` | **Covers:** GM-FR-08, BR-68-2 · **Given:** No task planned this week · **When:** Open the weekly summary · **Then:** "No tasks planned" | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-14` | **Covers:** GM-FR-07, 08 · **Given:** A partner at status In talks · **When:** Change the status to Agreed · **Then:** One history row; Stage history shows "In talks → Agreed"; the week's summary lists it under Stage changes | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-15` | **Covers:** D-68-3 · **Given:** A partner at status Active · **When:** Change the status to Completed · **Then:** One history row; no line in Stage history or the summary (both are stage Agreed) | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-16` | **Covers:** BR-68-3 · **Given:** A partner · **When:** Edit only their email · **Then:** No history row | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-17` | **Covers:** GM-FR-04 · **Given:** A gap with no source · **When:** Choose Helper and pick one · **Then:** No longer "Source needed" | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-18` | **Covers:** GM-FR-04, BR-68-4 · **Given:** A gap with a helper as source · **When:** Choose Partner and pick one · **Then:** The helper is cleared, with Undo; the partner is the source | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-19` | **Covers:** BR-68-4 · **Given:** User B's partner · **When:** User A links it to a gap by id · **Then:** 404; "We could not find this item." | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-20` | **Covers:** GM-FR-04 · **Given:** A gap with the text source "Dara, accountant" · **When:** Add as a new partner, Save · **Then:** Partner "Dara, accountant" at To contact, linked as the source | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-21` | **Covers:** GM-FR-05, BR-68-8 · **Given:** A gap with no source · **When:** Close gap · **Then:** Moves to Closed (1); not listed under Source needed on Gaps & Partners or in the weekly summary | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-22` | **Covers:** GM-FR-05 · **Given:** A closed gap with no source · **When:** Reopen · **Then:** Back in the open list and "Source needed" | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-23` | **Covers:** GM-FR-06 · **Given:** A resource gap · **When:** Set Resource type to Money; filter By goal by Money · **Then:** The chip shows Money; the gap is in the filtered list. A skill gap shows no Resource type | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-24` | **Covers:** GM-FR-07 · **Given:** A partner with no stage change since V68 · **When:** Open the partner page · **Then:** "No stage changes since {release date}." | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-25` | **Covers:** GM-FR-09 · **Given:** 12 weeks of planned tasks · **When:** Open the Dashboard · **Then:** The Progress chart has a Tasks done % line | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-26` | **Covers:** GM-FR-10 · **Given:** Previous take 30 (Pursuer) · **When:** Retake with total 41 · **Then:** "41 of 50 · Achiever. Up from Pursuer (+11)." | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-27` | **Covers:** GM-FR-10 · **Given:** Previous take 42 (Achiever) · **When:** Retake with total 36 · **Then:** "36 of 50 · Pursuer. Down from Achiever (−6). Scores go up and down; your next take opens on {date}." | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-28` | **Covers:** GM-FR-10 · **Given:** Previous take 30 (Pursuer) · **When:** Retake with total 32 · **Then:** "32 of 50 · Pursuer. Same band as last time (+2)." | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-29` | **Covers:** GM-FR-11 · **Given:** 12 users with known data · **When:** Open Growth metrics → Mentoring · **Then:** BO-1 to BO-4, Session time and Profile improves match; BO-5 shown once under Shared; no names, emails or ids in the response | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-30` | **Covers:** GM-FR-11 · **Given:** 9 users in a figure's base · **When:** Open Growth metrics · **Then:** That figure reads "Too few users (fewer than 10)" | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-31` | **Covers:** GM-FR-12 · **Given:** Plan your week on, Morning hour 07:00 · **When:** Reminder job runs on Monday 07:05 and Tuesday 07:05 · **Then:** One reminder on Monday with the link Open this week's plan; none on Tuesday | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |
| `AC-68-32` | **Covers:** GM-FR-12 · **Given:** A new user · **When:** Open Account settings → Reminders · **Then:** Plan your week (Mondays) is off | 11. Acceptance criteria (automated tests) | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 17, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – **Super-achiever mentoring gaps**<br>**Item:** Version · **Value:** 68.0.2 – As built<br>**Item:** Date · **Value:** 17 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – Sirymony Sot<br>**Item:** Parent documents · **Value:** [Super-achiever mentoring system – BRD](Steven%20K%20Scott/Super-achiever%20mentoring%20system%20–%20BRD.md) (FR-01 to FR-16, BR-01 to BR-09, NFR-01 to NFR-09, BO-1 to BO-5), [BRD 66](VMS_BRD_V66.0.0.md) (D-66-1 to D-66-16), [BRD 67](VMS_BRD_V67.0.0.md) (section 5.3, GW-FR-12, GW-FR-13, GW-FR-14, GW-FR-17, D-67-4), BRD 23 (D-23-3), BRD 38 (D-38-2)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Content and legal advisor, Khmer reviewer<br>**Version:** 68.0.0 · **Change:** First draft. Reviews the Super-achiever BRD against the system as built in V66 (`c42389a`) and fills what is still missing or only partly done. Keeps D-66-1: nothing is removed or merged · **Author:** BA<br>**Version:** 68.0.1 · **Change:** UX review. Uses the shared terms and screen rules of V67 section 5.3. Fixes a conflict on gap sources: D-68-4 said "a partner **or** a helper" while BR-68-4 allowed both; now one source, of one type (D-68-4, BR-68-4). Partner history is now shown as **stage** changes only, so a status change inside one stage (Active → Completed) no longer shows "Agreed → Agreed" (D-68-3). Week picker with This week / Next week. Exact wording for the retake comparison. "Resource kind" renamed **Resource type** (Helper already has a *kind*). Growth metrics figures defined per month with a numerator and a denominator. Every requirement now has an acceptance test (section 11) · **Author:** BA<br>**Version:** 68.0.2 · **Change:** As built (2026-12-17): section 9 records the `module_opens` table (V146), `changed_at` as a timestamp (V148) and `last_plan_week_reminder_on` (V149); new section 9.1 lists the endpoints; Profile improves has no target (it is watched, not judged); Q-68-1 to Q-68-5 built with the proposed answers · **Author:** Dev |
| 12. Implementation phases | **Phase:** 1 – Must · **Content:** V145–V148; action step note, planned week on tasks, This week's plan, gap source, stage history, weekly summary additions · **Requirements:** GM-FR-01, 02, 03, 04, 07, 08<br>**Phase:** 2 – Should · **Content:** Close a gap, resource type, Tasks done % on the Dashboard, retake comparison · **Requirements:** GM-FR-05, 06, 09, 10<br>**Phase:** 3 – Should / Could · **Content:** V149; Mentoring figures on Growth metrics (after V67 phase 3), Plan your week reminder · **Requirements:** GM-FR-11, 12<br>Each phase ends with `mvn verify` (line ≥ 94 %, branch ≥ 75 %), the full frontend suite with `--testTimeout=20000`, the build, and the Sonar new-code gate. V68 phases 1 and 2 need only V67 phase 1's weekly summary groups (GW-FR-17); if V68 ships first, its lines go to the end of the current summary and move into the groups when V67 phase 1 ships. Phase 3 needs V67's Growth metrics (GW-FR-14) and reminder hours (GW-FR-13). |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-68-1` | Three weekly measures (Task diligence %, Steps done %, Tasks done %) confuse users · **Mitigation:** One name and one help line each (V67 section 5.3); shown side by side in the This week group | 13. Risks | Risk recorded in V68 |
| `R-68-2` | Two ways to set a week (due date and planned week) · **Mitigation:** Planned week wins; with none, the due date decides (D-68-1); each row's chip says which; the empty field shows the hint | 13. Risks | Risk recorded in V68 |
| `R-68-3` | BO-3 is understated at first because older status changes were not recorded · **Mitigation:** Users who signed up before V68 are left out, and the report says so (GM-FR-11) | 13. Risks | Risk recorded in V68 |
| `R-68-4` | Coaches read private notes · **Mitigation:** The note is left out of coach views and the AI context (GM-NFR-02) | 13. Risks | Risk recorded in V68 |
| `R-68-5` | A user who had both a partner and a helper in mind loses one · **Mitigation:** The helper can stand for the partner (D-38-2); switching type has Undo | 13. Risks | Risk recorded in V68 |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

5 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-68-1` | Should This week's plan also show planned steps (V66) beside tasks? · **Proposed answer:** Yes, as a folded "Steps planned this week ({n})" list under the tasks | 14. Open questions | Proposed answer; product owner to confirm |
| `Q-68-2` | Should ticking a task in This week's plan ask for minutes, as the Daily Log does? · **Proposed answer:** No; keep one tick | 14. Open questions | Proposed answer; product owner to confirm |
| `Q-68-3` | Should "Add as a new partner" also create a helper (D-38-2)? · **Proposed answer:** No; the partner is enough, and the user can add a helper later | 14. Open questions | Proposed answer; product owner to confirm |
| `Q-68-4` | Is the 24-hour cap right for session time (D-68-7)? · **Proposed answer:** Yes; review after the first month of data | 14. Open questions | Proposed answer; product owner to confirm |
| `Q-68-5` | Should the action step note be required? · **Proposed answer:** No; optional (the BRD says "a short note", not a mandatory one) | 14. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Content and legal advisor<br>**Role:** Khmer reviewer |
