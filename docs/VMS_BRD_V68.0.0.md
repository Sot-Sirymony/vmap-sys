# BRD – Super-achiever mentoring: close the remaining gaps (V68)

Dec 17, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Super-achiever mentoring gaps** |
| Version | 68.0.2 – As built |
| Date | 17 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – Sirymony Sot |
| Parent documents | [Super-achiever mentoring system – BRD](Steven%20K%20Scott/Super-achiever%20mentoring%20system%20–%20BRD.md) (FR-01 to FR-16, BR-01 to BR-09, NFR-01 to NFR-09, BO-1 to BO-5), [BRD 66](VMS_BRD_V66.0.0.md) (D-66-1 to D-66-16), [BRD 67](VMS_BRD_V67.0.0.md) (section 5.3, GW-FR-12, GW-FR-13, GW-FR-14, GW-FR-17, D-67-4), BRD 23 (D-23-3), BRD 38 (D-38-2) |
| Related | [BRD 69](VMS_BRD_V69.0.0.md), [UX review of V67–V69](VMS_BRD_V67-V69_UX_REVIEW.md) |
| Approvers | Sponsor, Product owner, Content and legal advisor, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 68.0.0 | First draft. Reviews the Super-achiever BRD against the system as built in V66 (`c42389a`) and fills what is still missing or only partly done. Keeps D-66-1: nothing is removed or merged | BA |
| 68.0.1 | UX review. Uses the shared terms and screen rules of V67 section 5.3. Fixes a conflict on gap sources: D-68-4 said "a partner **or** a helper" while BR-68-4 allowed both; now one source, of one type (D-68-4, BR-68-4). Partner history is now shown as **stage** changes only, so a status change inside one stage (Active → Completed) no longer shows "Agreed → Agreed" (D-68-3). Week picker with This week / Next week. Exact wording for the retake comparison. "Resource kind" renamed **Resource type** (Helper already has a *kind*). Growth metrics figures defined per month with a numerator and a denominator. Every requirement now has an acceptance test (section 11) | BA |
| 68.0.2 | As built (2026-12-17): section 9 records the `module_opens` table (V146), `changed_at` as a timestamp (V148) and `last_plan_week_reminder_on` (V149); new section 9.1 lists the endpoints; Profile improves has no target (it is watched, not judged); Q-68-1 to Q-68-5 built with the proposed answers | Dev |

## 2. Executive summary

V66 built most of the Super-achiever BRD: the Profile Assessment, module action steps that unlock the next module,
goal gaps with "Source needed", partner stages with what each side brings, Setbacks & Attempts, the request
(persuasion) fields, the Passion Check, the weekly summary and CSV / PDF export. **Of 16 functional requirements, 7 are
met and 9 are partly met. Of 9 business rules, 5 are met, 2 are partly met and 2 conflict on purpose.** The five
business objectives cannot be measured yet.

What is still missing is mostly about the **week**, **partners** and **gaps**:

- **Tasks cannot be planned into a week** (FR-05). Steps have a planned week (V66), tasks do not, so the BRD's weekly
  completion (BR-04, called **Tasks done %** here) cannot be worked out. The weekly summary shows Steps done % instead.
- **Partner stage changes are not recorded.** The weekly summary counts any partner edit, so "the change to Agreed
  appears in that week's review" (FR-08 AC) is not met, and BO-3 ("a partner at Agreed within 90 days") cannot be
  measured.
- **An action step has no note** (FR-03: "mark it done with a short note").
- **A gap's source is free text only**: it cannot point to a partner or helper, and a resource gap has no type (money,
  time, equipment, contacts, FR-07).
- **No "plan your week" reminder** (FR-16). Only the review reminder exists.
- **The retake does not show progress.** A user cannot see whether their profile improved since the last take.
- **BO-1 to BO-5 and NFR-02** (20 minutes per session) are not measured.

V68 closes these with **no new page** (This week's plan is a view on Tasks), a few additive migrations, and a
Mentoring section on the Growth metrics report from V67.

## 3. Business objectives

BO-1 to BO-5 of the Super-achiever BRD apply unchanged. V68 adds:

| ID | Objective | Target | Measured by |
| --- | --- | --- | --- |
| BO-68-1 | Every Super-achiever objective is measurable | BO-1 to BO-5 on the Growth metrics report | The report (GM-FR-11) |
| BO-68-2 | No loss of data or features | 0 records removed or changed by V68 migrations | Migration review, route test |
| BO-68-3 | Planning a week is quick | Planning a task into a week takes one tap from the task row or bulk action | GM-FR-02, usability test |

## 4. Gap analysis

Status: **Met** (built and tested), **Partly** (built, with something missing), **Missing**, or **Conflicts** (built
differently on purpose).

### 4.1 Functional requirements

| BRD | Requirement (short) | Status | What the system has (V66) | Gap | V68 |
| --- | --- | --- | --- | --- | --- |
| FR-01 | 10-question self-assessment; profile; retake every 90 days | **Partly** | Profile Assessment, band and one-line hint, retake date, history (GS-FR-18) | No comparison with the last take ("up from Pursuer") | GM-FR-10 |
| FR-02 | 15 sessions in order; unlock when the previous action step is done | Met | 15 modules; unlock by action step or the existing completion rule (D-66-8) | – (the existing rule stays, D-68-6) | – |
| FR-03 | One action step per session; mark it done with a short note | **Partly** | Action step per module; *I did this action step* (GS-FR-19) | No note | GM-FR-01 |
| FR-04 | Dream → goals → steps → tasks | Met | The core hierarchy; a task needs a step | – | – |
| FR-05 | Schedule tasks into a weekly plan and mark them done | **Partly** | Due dates; "Due this week" filter (next 7 days); planned week on **steps** only | No planned week on tasks; no week plan view | GM-FR-02, GM-FR-03 |
| FR-06 | Missing skills per goal, each with a person or resource | **Partly** | Goal gaps (Skill / Resource) with a free-text source; "Source needed" (GS-FR-20) | The source cannot be a partner or helper; a gap cannot be closed | GM-FR-04, GM-FR-05 |
| FR-07 | Missing resources per goal: money, time, equipment, contacts | **Partly** | Resource gaps | No resource type | GM-FR-06 |
| FR-08 | Partners: what they bring, what I offer, outreach date, status | **Partly** | Brings, I offer, last contact, contact log, stages (D-66-5) | Stage changes are not recorded, so they cannot appear in the week's review | GM-FR-07 |
| FR-09 | Setback: what happened, causes, lesson, next attempt | Met | Setbacks & Attempts (GS-FR-23) | – | – |
| FR-10 | Pitch: who, what I want, their gain, their loss, my proof, my ask | Met | Requests: audience, request, benefit, their loss, my proof (GS-FR-22) | – | – |
| FR-11 | Weekly passion check; flag two low weeks | Met | Passion Check (GS-FR-27) | – | – |
| FR-12 | Weekly review: tasks done %, sessions, partner status changes, open setbacks, passion | **Partly** | GS-FR-30 has sessions, open setbacks, passion, Steps done %, partners edited | Tasks done % (BR-04); stage changes | GM-FR-08 |
| FR-13 | Dashboard: dream-to-task progress, 12 weeks | **Partly** | 8-week chart (V67 GW-FR-12 makes it 12 weeks and adds the Progress chart) | No Tasks done % line | GM-FR-09 |
| FR-14 | Private by default | Met | GS-FR-01, GS-NFR-03 | – | – |
| FR-15 | Export to CSV and PDF | Met | GS-FR-33 | New fields join the export (GM-NFR-04) | – |
| FR-16 | Reminders for the weekly plan and review | **Partly** | Sunday review reminder (GS-FR-34) | No "plan your week" reminder | GM-FR-12 |

### 4.2 Business rules

| Rule | Status | Note | V68 |
| --- | --- | --- | --- |
| BR-01 Unlock only by action step | **Conflicts** | Unlock also by the existing completion rule (D-66-8), so nobody loses a module they opened | – (D-68-6) |
| BR-02 One active dream | **Conflicts** | Many active dreams; one current dream (D-66-3) | – (D-68-6) |
| BR-03 Task → step → goal → active dream | Met | The hierarchy; the summaries read the current dream | – |
| BR-04 Weekly completion % = tasks done ÷ tasks planned that week | **Partly** | Steps only | GM-FR-02, GM-FR-08 (Tasks done %) |
| BR-05 Gap with no source flagged | Met | GS-FR-20; a linked partner or helper counts as a source (GM-FR-04) | GM-FR-04 |
| BR-06 Partner stages | Met | D-66-5 | – |
| BR-07 Setback complete needs lesson and next attempt | Met | – | – |
| BR-08 Two low passion checks → prompt | Met | – | – |
| BR-09 Weekly review Mon–Sun, unlocks Sunday | **Partly** | Running summary all week; Sunday fields wait for Sunday (D-66-12, D-67-5) | – |

### 4.3 Objectives, non-functional and other

| Item | Status | Gap | V68 |
| --- | --- | --- | --- |
| BO-1 to BO-5 | **Missing** | Not measured; BO-3 needs stage history | GM-FR-07, GM-FR-11 |
| NFR-02 Session + action step ≤ 20 min | **Missing** | Not measured | BR-68-9, GM-FR-11 |
| Secondary metric: profile improves on retake | **Missing** | – | GM-FR-10, GM-FR-11 |
| R-05 / open question: skip a locked session | Answered | No skip (Q-66-4); the existing completion rule already keeps opened modules open | – |
| Session content (15 sessions, action steps) | Content | Placeholder wording pending review (Q-66-1) | – |
| NFR-03 Encrypted at rest | **Partly** | Same as V67 Q-67-3 | – |

## 5. Scope

### 5.1 In scope

GM-FR-01 to GM-FR-12 (section 7), their migrations (section 9) and Khmer drafts for every new string. The terms and
screen rules UX-01 to UX-07 of [V67 section 5.3](VMS_BRD_V67.0.0.md) apply to every requirement here.

### 5.2 Out of scope

- Removing or merging anything (D-66-1); limiting users to one dream (D-68-6).
- A mentor marketplace or matching with real people (BRD scope; R-03).
- Writing the final session content (content advisor, Q-66-1).
- Building the Growth metrics report, the Progress chart, the reminder rows or the weekly summary groups. They are V67
  (GW-FR-14, GW-FR-12, GW-FR-13, GW-FR-17); V68 only adds to them.

## 6. Decisions (proposed)

| ID | Decision | Why |
| --- | --- | --- |
| D-68-1 | **Tasks get a planned week** (optional, stored as its Monday), as steps did in V66. A task is **planned for a week** when its planned week is that week, or, with no planned week, its due date falls in that week. The planned week wins over the due date | BR-04 works for every existing task with no data change |
| D-68-2 | **Tasks done %** (BR-04) = tasks planned for the week that are Completed ÷ tasks planned for the week, archived tasks left out. It sits beside Steps done % and Task diligence %, each with its help line from V67 section 5.3 | Three measures, each named and explained once |
| D-68-3 | **Stage history.** Every partner status change writes a row (from status, to status, date). Users see it as stages: a row is shown and counted only when the stage changes (Active → Completed is "Agreed" both times and is not shown). Rows start from V68: earlier changes are not rebuilt. The existing "partners edited" count stays | FR-08 AC, BO-3; no guessed history; no "Agreed → Agreed" lines |
| D-68-4 | **A gap has one source, of one type: a partner, a helper or text.** Choosing a type clears the other types (with Undo). A gap with a source is not "Source needed" (BR-05). A helper may stand for a partner (D-38-2), so allowing both on one gap would only duplicate. A gap can be **closed**; a closed gap leaves "Source needed" | FR-06 data; one clear answer to "who fills this gap?" |
| D-68-5 | **Resource type** is optional on resource gaps: Money, Time, Equipment, Contacts, Other. Skill gaps do not show it | FR-07 |
| D-68-6 | BR-01 and BR-02 conflict with D-66-8 and D-66-3. Both V66 decisions stay | D-66-1 |
| D-68-7 | **Session time** = from the first time a module is opened to its action step being ticked, kept only in one sitting (under 24 hours). Used only on Growth metrics; never shown to the user as a timer | NFR-02 without a timer on screen |
| D-68-8 | The Mentoring figures follow D-67-4: anonymous figures only, the 10-user floor and the same permission | D-23-3 |

## 7. Functional requirements

Each requirement follows the screen rules UX-01 to UX-07 (V67 section 5.3).

| ID | Requirement | Source | Priority |
| --- | --- | --- | --- |
| GM-FR-01 | **Action step note.** Ticking **I did this action step** shows, under it, **Note (optional)** (up to 1,000 characters) and **Save**. Save completes the module, unlocks the next one and shows the note under the action step. **Edit note** changes it later. Over the limit: "Keep it to 1,000 characters." | FR-03 | Must |
| GM-FR-02 | **Planned week on tasks** (D-68-1). The task form and the record drawer gain **Planned week (optional)** with four choices: **This week**, **Next week**, **Pick a week…** (a calendar; any day picked saves its Monday) and **Clear**. While empty it shows the hint "Uses the due date: Week of {date}" or, with no due date, "Not planned". Tasks gains three bulk actions: **Plan for this week**, **Plan for next week**, **Clear planned week** | FR-05 | Must |
| GM-FR-03 | **This week's plan.** Tasks gains a view **This week's plan** beside its other views. It lists the tasks planned for the week (D-68-1), archived tasks left out, grouped by dream and then goal. The header shows "Week of {date}", **‹** and **›** for the previous and next week, a **This week** button (hidden on the current week) and the Tasks done % line (GM-FR-08). Each row: a **Done** tick, title, due date and a chip saying why it is listed: **Planned** or **By due date**. Ticking sets the task to Completed (progress 100 %) with Undo; unticking returns it to the status it had before (In Progress if unknown). Ticking never changes the step or goal status; the existing "all tasks of this step are done – mark the step completed?" suggestion still appears. Empty week: "No tasks planned for this week. Select tasks on Tasks and choose Plan for this week." | FR-05 | Must |
| GM-FR-04 | **Gap source** (D-68-4). A goal gap's **Source** field has the hint "Who or what can fill this gap?" and three options: **Partner** (pick one), **Helper** (pick one) or **Text** (write it). Existing free-text sources show as Text. With Text chosen and filled, **Add as a new partner** opens the partner form with Name filled from the text and Status *To contact*; saving it makes that partner the source. Cancelling changes nothing | FR-06, BR-05 | Must |
| GM-FR-05 | **Close a gap.** Each open gap has **Close gap**; a closed gap has **Reopen**. Closed gaps move to a folded **Closed ({n})** list under their goal and leave "Source needed" on Gaps & Partners and in the weekly summary | FR-06 | Should |
| GM-FR-06 | **Resource type** (D-68-5). Resource gaps gain **Resource type (optional)**, shown as a chip on the gap. Gaps & Partners → By goal gains a **Resource type** filter | FR-07 | Should |
| GM-FR-07 | **Stage history** (D-68-3). The partner page gains **Stage history**: date and from stage → to stage, newest first. For a partner whose stage has not changed since V68: "No stage changes since {release date}." | FR-08 | Must |
| GM-FR-08 | **Weekly summary additions** (in the V67 GW-FR-17 groups). **This week** gains **Tasks done %**: "{done} of {planned} · {percent}%" with its help line; with nothing planned: "No tasks planned" (BR-68-2). **Partners and gaps** gains **Stage changes**: each stage change of the week (partner, from → to, date); none: "No stage changes this week." The existing partners edited count stays in the same group | FR-12, FR-08 AC | Must |
| GM-FR-09 | **Tasks done % on the Dashboard.** The Progress chart (V67 GW-FR-12) gains a Tasks done % line. Until V67 phase 2 ships, the line is added to the existing 8-week chart | FR-13 | Should |
| GM-FR-10 | **Retake comparison.** After a Profile Assessment retake, the result reads: up a band: "{total} of 50 · {band}. Up from {old band} (+{n})."; same band: "{total} of 50 · {band}. Same band as last time ({+n}, {−n} or no change)."; down a band: "{total} of 50 · {band}. Down from {old band} (−{n}). Scores go up and down; your next take opens on {date}." The first take shows no comparison. History lists each take with date, total and band | FR-01, secondary metric | Should |
| GM-FR-11 | **Growth metrics → Mentoring** (D-68-8), for the chosen month. **BO-1 Quick start**: users who signed up in the month and created a dream, goal, step and task within 7 days of sign-up ÷ users who signed up in the month at least 7 days before its end. **BO-2 Path finished**: users who signed up 6–7 months before the month's end with all 15 modules done ÷ those users. **BO-3 Partner agreed**: users who signed up 90–120 days before the month's end, and after the V68 release, with a partner reaching the Agreed stage within 90 days of sign-up ÷ those users; a note reads "Users who signed up before {release date} are left out." **BO-4 Weekly tasks done**: the average Tasks done % over user-weeks in the month with at least one task planned. **BO-5 Retention**: shown once under Shared (V67 GW-FR-14). **Session time** (NFR-02): median session minutes (D-68-7). **Profile improves**: retakes in the month with a higher total than the take before ÷ retakes in the month | BO-1 to BO-5, NFR-02 | Should |
| GM-FR-12 | **Plan your week reminder.** Account settings → Reminders gains the row **Plan your week (Mondays)**, off by default. It is sent on Monday at the Morning hour (V67 GW-FR-13; 08:00 before that ships), at most once (BR-67-7). Subject "Plan your week"; one line "Choose the tasks you will do this week."; a link **Open this week's plan** | FR-16 | Could |

## 8. Business rules

| ID | Rule |
| --- | --- |
| BR-68-1 | Planned week is always a Monday; any other date is moved to its Monday on save |
| BR-68-2 | Tasks done % is empty ("No tasks planned") when no task is planned for the week; it is never 0 % of 0 |
| BR-68-3 | A status history row is written only when the status changes, never on other edits. It is shown and counted only when the stage changes |
| BR-68-4 | A gap has at most one source: a partner, a helper or text. A linked partner or helper must belong to the same user; otherwise 404 and "We could not find this item." |
| BR-68-5 | Tasks done % counts a task as done when its status is Completed when the figure is read; archived tasks are left out of both counts |
| BR-68-6 | V68 migrations only add tables, columns, enum values, constraints that every existing row meets, and reference rows (as BR-66-1) |
| BR-68-7 | Ticking a task done in This week's plan never changes its step or goal status |
| BR-68-8 | Only open gaps with no source are "Source needed"; closed gaps never are |
| BR-68-9 | The first time a user opens a module is recorded once and never updated. Session time counts only first open to action step, in one sitting (D-68-7) |

## 9. Data changes (migrations)

All additive (BR-68-6). Numbers follow V67's V140–V144.

| Migration | Change |
| --- | --- |
| V145__task_planned_week.sql | `task_items.planned_week` (nullable date, always a Monday); index `(user_id, planned_week)` |
| V146__module_action_note.sql | `module_completions.action_note` (up to 1,000 characters). As built, the first open goes in a table of its own, `module_opens` (user, `module_number`, `first_opened_at`; one row per user and module), because a completion row exists only once a module is done. Removed with the account and included in the export |
| V147__goal_gap_links.sql | `goal_gaps.partner_id`, `helper_id` (nullable FKs, set to null if the partner or helper is deleted), `resource_type` (Money, Time, Equipment, Contacts, Other; kept on resource gaps only), `closed_at`; check that at most one of partner, helper and source text is set (every existing row meets it) |
| V148__partner_status_changes.sql | Table `partner_status_changes` (user, partner, from_status, to_status, `changed_at` timestamp). As built, a JPA entity listener on Partner writes the row in the same transaction wherever the status changes (the partner form, quick status, contact log, sent message, follow-up action and its undo). The V68 release date is this migration's install date |
| V149__plan_week_reminder.sql | `app_users.reminder_plan_week` default false, and `last_plan_week_reminder_on` so it is sent at most once a day (BR-67-7) |

### 9.1 Endpoints (as built)

| Endpoint | Purpose |
| --- | --- |
| `GET /api/v1/tasks/week-plan?weekStart=` | This week's plan for the week holding `weekStart` (today's week if left out): rows with the reason PLANNED or DUE, Tasks done, planned steps |
| `PATCH /api/v1/tasks/planned-week` | Plans up to 500 tasks for one week (any day saves its Monday); a blank week clears it. Another user's task: 404 |
| `PUT /api/v1/tasks/{id}` | `plannedWeek` added: left out keeps the week, blank clears it |
| `GET /api/v1/partners/{id}/stage-history` | Stage changes, newest first, and the date history starts |
| `PUT /api/v1/growth/goal-gaps/{id}/closed` | Closes or reopens a gap |
| `PUT /api/v1/modules/{number}/action-step` | Optional body `{ "note": "…" }`; calling it again edits the note and keeps the date |

## 10. Non-functional requirements

| ID | Requirement |
| --- | --- |
| GM-NFR-01 | This week's plan loads in under 2 s on 4G for 200 tasks (NFR-01) |
| GM-NFR-02 | Action step notes, gap sources and stage history are private like the rest (GS-NFR-03). A coach of an active cohort sees module completion as today, but not the action step note. Notes are left out of the AI context |
| GM-NFR-03 | Screen rule UX-07: the week picker, the **‹ ›** arrows and the Done ticks are labelled ("Previous week", "Next week", "Mark {task} done") and keyboard usable |
| GM-NFR-04 | Account export (JSON, CSV, PDF, Excel) and account deletion include every new column and table (NFR-07) |
| GM-NFR-05 | Every new string is added to `km.ts` and listed in `docs/km-review-v68.csv` |

## 11. Acceptance criteria (automated tests)

| Test | Covers | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-68-01 | GM-FR-01 | Module 3 open | Tick its action step, write "Called two people", Save | Saved with the note; module 4 unlocks; the note shows under the action step |
| AC-68-02 | GM-FR-01 | A done action step with a note | Edit note, Save | The new note shows |
| AC-68-03 | GM-NFR-02 | A coach of the user's active cohort | Opens the user's module 3 | Completion shown; no note |
| AC-68-04 | GM-FR-02, BR-68-1 | A task | Pick a week… and choose a Thursday | Stored as that week's Monday; shown as "Week of {Monday}" |
| AC-68-05 | GM-FR-02 | Three tasks selected on Tasks | Plan for next week | All three planned for next Monday |
| AC-68-06 | GM-FR-02 | A task with no planned week, due 23 Dec | Open the task form | Hint "Uses the due date: Week of 21 Dec" |
| AC-68-07 | GM-FR-03, D-68-1 | A task due Wednesday of this week, no planned week | Open This week's plan | Listed with the chip By due date |
| AC-68-08 | GM-FR-03, D-68-1 | A task planned for next week, due this week | Open This week's plan, then › | Not listed this week; listed next week with the chip Planned |
| AC-68-09 | GM-FR-03, BR-68-7 | An In Progress task in This week's plan, the last open task of its step | Tick Done | Task Completed with Undo; step status unchanged; the "mark the step completed?" suggestion appears |
| AC-68-10 | GM-FR-03 | A task ticked Done from In Progress | Untick | Back to In Progress |
| AC-68-11 | GM-FR-03 | No task planned this week | Open This week's plan | "No tasks planned for this week. Select tasks on Tasks and choose Plan for this week." |
| AC-68-12 | GM-FR-08, D-68-2 | 10 tasks planned this week, 7 Completed, 1 archived and Completed | Open the weekly summary | This week shows "7 of 10 · 70%" (the archived task is left out) |
| AC-68-13 | GM-FR-08, BR-68-2 | No task planned this week | Open the weekly summary | "No tasks planned" |
| AC-68-14 | GM-FR-07, 08 | A partner at status In talks | Change the status to Agreed | One history row; Stage history shows "In talks → Agreed"; the week's summary lists it under Stage changes |
| AC-68-15 | D-68-3 | A partner at status Active | Change the status to Completed | One history row; no line in Stage history or the summary (both are stage Agreed) |
| AC-68-16 | BR-68-3 | A partner | Edit only their email | No history row |
| AC-68-17 | GM-FR-04 | A gap with no source | Choose Helper and pick one | No longer "Source needed" |
| AC-68-18 | GM-FR-04, BR-68-4 | A gap with a helper as source | Choose Partner and pick one | The helper is cleared, with Undo; the partner is the source |
| AC-68-19 | BR-68-4 | User B's partner | User A links it to a gap by id | 404; "We could not find this item." |
| AC-68-20 | GM-FR-04 | A gap with the text source "Dara, accountant" | Add as a new partner, Save | Partner "Dara, accountant" at To contact, linked as the source |
| AC-68-21 | GM-FR-05, BR-68-8 | A gap with no source | Close gap | Moves to Closed (1); not listed under Source needed on Gaps & Partners or in the weekly summary |
| AC-68-22 | GM-FR-05 | A closed gap with no source | Reopen | Back in the open list and "Source needed" |
| AC-68-23 | GM-FR-06 | A resource gap | Set Resource type to Money; filter By goal by Money | The chip shows Money; the gap is in the filtered list. A skill gap shows no Resource type |
| AC-68-24 | GM-FR-07 | A partner with no stage change since V68 | Open the partner page | "No stage changes since {release date}." |
| AC-68-25 | GM-FR-09 | 12 weeks of planned tasks | Open the Dashboard | The Progress chart has a Tasks done % line |
| AC-68-26 | GM-FR-10 | Previous take 30 (Pursuer) | Retake with total 41 | "41 of 50 · Achiever. Up from Pursuer (+11)." |
| AC-68-27 | GM-FR-10 | Previous take 42 (Achiever) | Retake with total 36 | "36 of 50 · Pursuer. Down from Achiever (−6). Scores go up and down; your next take opens on {date}." |
| AC-68-28 | GM-FR-10 | Previous take 30 (Pursuer) | Retake with total 32 | "32 of 50 · Pursuer. Same band as last time (+2)." |
| AC-68-29 | GM-FR-11 | 12 users with known data | Open Growth metrics → Mentoring | BO-1 to BO-4, Session time and Profile improves match; BO-5 shown once under Shared; no names, emails or ids in the response |
| AC-68-30 | GM-FR-11 | 9 users in a figure's base | Open Growth metrics | That figure reads "Too few users (fewer than 10)" |
| AC-68-31 | GM-FR-12 | Plan your week on, Morning hour 07:00 | Reminder job runs on Monday 07:05 and Tuesday 07:05 | One reminder on Monday with the link Open this week's plan; none on Tuesday |
| AC-68-32 | GM-FR-12 | A new user | Open Account settings → Reminders | Plan your week (Mondays) is off |

## 12. Implementation phases

| Phase | Content | Requirements |
| --- | --- | --- |
| 1 – Must | V145–V148; action step note, planned week on tasks, This week's plan, gap source, stage history, weekly summary additions | GM-FR-01, 02, 03, 04, 07, 08 |
| 2 – Should | Close a gap, resource type, Tasks done % on the Dashboard, retake comparison | GM-FR-05, 06, 09, 10 |
| 3 – Should / Could | V149; Mentoring figures on Growth metrics (after V67 phase 3), Plan your week reminder | GM-FR-11, 12 |

Each phase ends with `mvn verify` (line ≥ 94 %, branch ≥ 75 %), the full frontend suite with `--testTimeout=20000`, the
build, and the Sonar new-code gate. V68 phases 1 and 2 need only V67 phase 1's weekly summary groups (GW-FR-17); if V68
ships first, its lines go to the end of the current summary and move into the groups when V67 phase 1 ships. Phase 3
needs V67's Growth metrics (GW-FR-14) and reminder hours (GW-FR-13).

## 13. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| R-68-1 | Three weekly measures (Task diligence %, Steps done %, Tasks done %) confuse users | One name and one help line each (V67 section 5.3); shown side by side in the This week group |
| R-68-2 | Two ways to set a week (due date and planned week) | Planned week wins; with none, the due date decides (D-68-1); each row's chip says which; the empty field shows the hint |
| R-68-3 | BO-3 is understated at first because older status changes were not recorded | Users who signed up before V68 are left out, and the report says so (GM-FR-11) |
| R-68-4 | Coaches read private notes | The note is left out of coach views and the AI context (GM-NFR-02) |
| R-68-5 | A user who had both a partner and a helper in mind loses one | The helper can stand for the partner (D-38-2); switching type has Undo |

## 14. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-68-1 | Should This week's plan also show planned steps (V66) beside tasks? | Yes, as a folded "Steps planned this week ({n})" list under the tasks |
| Q-68-2 | Should ticking a task in This week's plan ask for minutes, as the Daily Log does? | No; keep one tick |
| Q-68-3 | Should "Add as a new partner" also create a helper (D-38-2)? | No; the partner is enough, and the user can add a helper later |
| Q-68-4 | Is the 24-hour cap right for session time (D-68-7)? | Yes; review after the first month of data |
| Q-68-5 | Should the action step note be required? | No; optional (the BRD says "a short note", not a mandatory one) |

## Sign-off

| Name | Role | Decision | Date |
| --- | --- | --- | --- |
| | Sponsor | | |
| | Product owner | | |
| | Content and legal advisor | | |
| | Khmer reviewer | | |
