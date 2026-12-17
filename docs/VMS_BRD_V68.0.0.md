# BRD – Super-achiever mentoring: close the remaining gaps (V68)

Dec 17, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Super-achiever mentoring gaps** |
| Version | 68.0.0 – Draft |
| Date | 17 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – Sirymony Sot |
| Parent documents | [Super-achiever mentoring system – BRD](Steven%20K%20Scott/Super-achiever%20mentoring%20system%20–%20BRD.md) (FR-01 to FR-16, BR-01 to BR-09, NFR-01 to NFR-09, BO-1 to BO-5), [BRD 66](VMS_BRD_V66.0.0.md) (D-66-1 to D-66-16), [BRD 67](VMS_BRD_V67.0.0.md) (GW-FR-12, GW-FR-14, D-67-4), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Content and legal advisor, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 68.0.0 | First draft. Reviews the Super-achiever BRD against the system as built in V66 (`c42389a`) and fills what is still missing or only partly done. Keeps D-66-1: nothing is removed or merged | BA |

## 2. Executive summary

V66 built most of the Super-achiever BRD: the profile assessment, module action steps that unlock the next module,
goal gaps with "Source needed", partner stages with what each side brings, Setbacks & Attempts, the request
(persuasion) fields, the Passion Check, the weekly summary and CSV / PDF export. **Of 16 functional requirements, 7 are
met and 9 are partly met. Of 9 business rules, 5 are met, 2 are partly met and 2 conflict on purpose.** The five
business objectives cannot be measured yet.

What is still missing is mostly about the **week**, **partners** and **gaps**:

- **Tasks cannot be planned into a week** (FR-05). Steps have a planned week (V66), tasks do not, so the BRD's weekly
  completion % (BR-04: tasks done ÷ tasks planned for the week) cannot be worked out. The weekly summary shows
  *steps* done % instead.
- **Partner status changes are not recorded.** The weekly summary counts any partner edit as an "update", so "the
  change to Agreed appears in that week's review" (FR-08 AC) is not met, and BO-3 ("a partner at Agreed within 90
  days") cannot be measured.
- **An action step has no note** (FR-03: "mark it done with a short note").
- **A gap's source is free text only**: it cannot point to a partner or helper (data: "optionally one Partner"), and a
  resource gap has no kind (money, time, equipment, contacts, FR-07).
- **No weekly-plan reminder** (FR-16). Only the review reminder exists.
- **The retake does not show progress.** A user cannot see whether their profile improved since the last take (the
  BRD's secondary metric).
- **BO-1 to BO-5 and NFR-02** (20 minutes per session) are not measured.

V68 closes these with **no new user page**, a few additive migrations, and new figures on the Growth metrics report
proposed in V67.

## 3. Business objectives

BO-1 to BO-5 of the Super-achiever BRD apply unchanged. V68 adds:

| ID | Objective | Target | Measured by |
| --- | --- | --- | --- |
| BO-68-1 | Every Super-achiever objective is measurable | BO-1 to BO-5 on the Growth metrics report | The report (GM-FR-11) |
| BO-68-2 | No loss of data or features | 0 records removed or changed by V68 migrations | Migration review, route test |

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
| FR-06 | Missing skills per goal, each with a person or resource | **Partly** | Goal gaps (SKILL / RESOURCE) with a free-text source; "Source needed" (GS-FR-20) | The source cannot be a partner or helper; a gap cannot be closed | GM-FR-04, GM-FR-05 |
| FR-07 | Missing resources per goal: money, time, equipment, contacts | **Partly** | RESOURCE gaps | No resource kind | GM-FR-06 |
| FR-08 | Partners: what they bring, what I offer, outreach date, status | **Partly** | Brings, I offer, last contact, contact log, stages (D-66-5) | Status changes are not recorded, so they cannot appear in the week's review | GM-FR-07 |
| FR-09 | Setback: what happened, causes, lesson, next attempt | Met | Setbacks & Attempts (GS-FR-23) | – | – |
| FR-10 | Pitch: who, what I want, their gain, their loss, my proof, my ask | Met | Requests: audience, request, benefit, their loss, my proof (GS-FR-22) | – | – |
| FR-11 | Weekly passion check; flag two low weeks | Met | Passion Check (GS-FR-27) | – | – |
| FR-12 | Weekly review: tasks done %, sessions, partner status changes, open setbacks, passion | **Partly** | GS-FR-30 has sessions, open setbacks, passion, **steps** done %, partner **edits** | Tasks done % (BR-04); partner status changes | GM-FR-08 |
| FR-13 | Dashboard: dream-to-task progress, 12 weeks | **Partly** | 8-week chart (V67 GW-FR-12 makes it 12) | No weekly tasks-done % line | GM-FR-09 |
| FR-14 | Private by default | Met | GS-FR-01, GS-NFR-03 | – | – |
| FR-15 | Export to CSV and PDF | Met | GS-FR-33 | New fields join the export (GM-NFR-04) | – |
| FR-16 | Reminders for the weekly plan and review | **Partly** | Sunday review reminder (GS-FR-34) | No "plan your week" reminder | GM-FR-12 |

### 4.2 Business rules

| Rule | Status | Note | V68 |
| --- | --- | --- | --- |
| BR-01 Unlock only by action step | **Conflicts** | Unlock also by the existing completion rule (D-66-8), so nobody loses a module they opened | – (D-68-6) |
| BR-02 One active dream | **Conflicts** | Many active dreams; one **current dream** (D-66-3) | – (D-68-6) |
| BR-03 Task → step → goal → active dream | Met | The hierarchy; the summaries read the current dream | – |
| BR-04 Weekly completion % = tasks done ÷ tasks planned that week | **Partly** | Steps only | GM-FR-02, GM-FR-08 |
| BR-05 Gap with no source flagged | Met | GS-FR-20; a linked partner or helper counts as a source (GM-FR-04) | GM-FR-04 |
| BR-06 Partner stages | Met | D-66-5 | – |
| BR-07 Setback complete needs lesson and next attempt | Met | – | – |
| BR-08 Two low passion checks → prompt | Met | – | – |
| BR-09 Weekly review Mon–Sun, unlocks Sunday | **Partly** | Running summary all week; Sunday fields wait for Sunday (D-66-12, D-67-5) | – |

### 4.3 Objectives, non-functional and other

| Item | Status | Gap | V68 |
| --- | --- | --- | --- |
| BO-1 to BO-5 | **Missing** | Not measured; BO-3 needs partner status history | GM-FR-07, GM-FR-11 |
| NFR-02 Session + action step ≤ 20 min | **Missing** | Not measured | GM-FR-01, GM-FR-11 |
| Secondary metric: profile improves on retake | **Missing** | – | GM-FR-10, GM-FR-11 |
| R-05 / open question: skip a locked session | Answered | No skip (Q-66-4); the existing completion rule already keeps opened modules open | – |
| Session content (15 sessions, action steps) | Content | Placeholder wording pending review (Q-66-1) | – |
| NFR-03 Encrypted at rest | **Partly** | Same as V67 Q-67-3 | – |

## 5. Scope

### 5.1 In scope

GM-FR-01 to GM-FR-12 (section 7), their migrations (section 9) and Khmer drafts for every new string.

### 5.2 Out of scope

- Removing or merging anything (D-66-1); limiting users to one dream (D-68-6).
- A mentor marketplace or matching with real people (BRD scope; R-03).
- Writing the final session content (content advisor, Q-66-1).
- Building the Growth metrics report itself. It is V67 GW-FR-14; V68 only adds figures to it.

## 6. Decisions (proposed)

| ID | Decision | Why |
| --- | --- | --- |
| D-68-1 | **Tasks get a planned week** (a Monday, optional), as steps did in V66. A task with no planned week counts in the week its **due date** falls in. "Planned for the week" = planned week is that Monday, or (no planned week) due date in that Monday–Sunday | BR-04 works for every existing task with no data change |
| D-68-2 | **Weekly tasks-done %** (BR-04) = planned tasks Completed ÷ planned tasks for the week. It sits beside planned steps done % (V66) and task diligence % (D-66-6). Each has a plain label and a line saying what it counts | Three measures, each named |
| D-68-3 | **Partner status history.** Every partner status change writes a row (from, to, date). Rows start from V68: earlier changes are not rebuilt. The weekly summary lists the week's changes. "Partner updates" (any edit) stays, as an engine signal | FR-08 AC, BO-3; no guessed history |
| D-68-4 | **A gap's source can be a partner or a helper.** A goal gap gains an optional partner **or** helper link, plus the existing free text. Any of the three counts as a source (BR-05). A gap can be **closed**; a closed gap leaves the weekly flags | FR-06 data, D-38-2 (helpers may stand for partners) |
| D-68-5 | **Resource kind** is optional on RESOURCE gaps: Money, Time, Equipment, Contacts, Other | FR-07 |
| D-68-6 | BR-01 and BR-02 conflict with D-66-8 and D-66-3. Both V66 decisions stay | D-66-1 |
| D-68-7 | **Session time** = from the first time a module is opened to its action step being ticked, kept only when under 24 hours (a longer gap is not one sitting). Used only in the Growth metrics report | NFR-02 without a timer on screen |
| D-68-8 | The new Growth metrics figures follow D-67-4: anonymous figures only, the 10-user floor and the same permission | D-23-3 |

## 7. Functional requirements

| ID | Requirement | Source | Priority |
| --- | --- | --- | --- |
| GM-FR-01 | *I did this action step* opens a short **note** box (optional, up to 1,000 characters) before saving. The note shows under the action step on the module page. The module page records when it was first opened (D-68-7) | FR-03, NFR-02 | Must |
| GM-FR-02 | Tasks gain **Planned week** (D-68-1): in the task form, the record drawer and as a bulk action on Tasks ("Plan for this week" / "Plan for next week"). Any date picked is saved as its Monday | FR-05 | Must |
| GM-FR-03 | Tasks gets a **This week's plan** view: the tasks planned for the current Monday–Sunday (D-68-1), grouped by dream and goal, with a done tick and the running tasks-done %. Previous / next week arrows. Untick and tick follow the normal status rules (a goal stays as it is) | FR-05 | Must |
| GM-FR-04 | A goal gap gains **Who or what can supply it**: pick a partner, pick a helper, or write text (D-68-4). A gap with any of the three is not "Source needed". From a gap, **Add as a partner** creates a partner (status To contact) and links it | FR-06, BR-05 | Must |
| GM-FR-05 | A gap can be marked **Closed** (and reopened). Closed gaps show folded under the goal and leave the weekly "Source needed" list | FR-06 | Should |
| GM-FR-06 | RESOURCE gaps gain an optional **kind** (D-68-5), shown as a chip and filterable on Gaps & Partners | FR-07 | Should |
| GM-FR-07 | Each partner status change is recorded (D-68-3) and shown on the partner page as **Status history** (date, from → to, as stages) | FR-08 | Must |
| GM-FR-08 | The weekly summary gains **Tasks done (planned this week)**: "{done} of {planned} · {percent}%" (BR-04), and **Partner changes**: each status change of the week (partner, from → to, date). The engine "Partnering" counts a status change | FR-12, FR-08 AC | Must |
| GM-FR-09 | The dashboard chart adds a **Tasks done %** line (BR-04) per week, over the 12 weeks of V67 GW-FR-12 (8 weeks until V67 ships) | FR-13 | Should |
| GM-FR-10 | After a profile retake, the result shows the change: "{total} of 50, {band} – up from {band} ({+n})", "same band (+n)" or "down from …" with a kind line. History shows each take with its band | FR-01, secondary metric | Should |
| GM-FR-11 | The Growth metrics report (V67 GW-FR-14) gains a **Mentoring** section for the chosen period: BO-1 % of new users with a dream, goal, step and task created within 7 days of sign-up; BO-2 % of users who signed up 6–7 months before with all 15 modules done; BO-3 % of users active in the period with a partner reaching Agreed within 90 days of sign-up (from status history; users who signed up before V68 are left out and the count says so); BO-4 average weekly tasks-done % (BR-04) over weeks with planned tasks; BO-5 90-day retention (shared with V67); NFR-02 median session minutes (D-68-7); share of retakes with a higher total | BO-1 to BO-5, NFR-02 | Should |
| GM-FR-12 | Account → Reminders gains **Monday: plan your week** (off by default): "Plan this week's tasks", with a link to This week's plan. It is sent once on Monday at the morning hour (V67 GW-FR-13) | FR-16 | Could |

## 8. Business rules

| ID | Rule |
| --- | --- |
| BR-68-1 | Planned week is always a Monday; any other date is moved to its Monday on save |
| BR-68-2 | Weekly tasks-done % is empty ("No tasks planned") when no task is planned for the week; it is never 0 % of 0 |
| BR-68-3 | A partner status history row is written only when the status changes, never on other edits |
| BR-68-4 | A gap links to at most one partner and at most one helper; both must belong to the same user (else 404) |
| BR-68-5 | Session time counts only the first open to the action step, and only when under 24 hours |
| BR-68-6 | V68 migrations only add tables, columns, enum values and reference rows (as BR-66-1) |

## 9. Data changes (migrations)

All additive (BR-68-6). Numbers follow V67's V140–V144.

| Migration | Change |
| --- | --- |
| V145__task_planned_week.sql | `task_items.planned_week` (nullable date); index `(user_id, planned_week)` |
| V146__module_action_note.sql | `module_completions.action_note`, `first_opened_at` |
| V147__goal_gap_links.sql | `goal_gaps.partner_id`, `helper_id` (nullable FKs), `resource_kind`, `closed_at` |
| V148__partner_status_changes.sql | Table `partner_status_changes` (user, partner, from_status, to_status, changed_on) |
| V149__plan_week_reminder.sql | `app_users.reminder_plan_week` default false |

## 10. Non-functional requirements

| ID | Requirement |
| --- | --- |
| GM-NFR-01 | This week's plan loads in under 2 s on 4G for 200 tasks (NFR-01) |
| GM-NFR-02 | Action step notes, gap links and status history are private like the rest (GS-NFR-03). A coach of an active cohort sees module completion as today, but not the action step note |
| GM-NFR-03 | Planned week pickers and the week arrows are labelled and keyboard usable (WCAG 2.1 AA) |
| GM-NFR-04 | Account export (JSON, CSV, PDF, Excel) and account deletion include every new column and table (NFR-07) |
| GM-NFR-05 | Every new string is added to `km.ts` and listed in `docs/km-review-v68.csv` |

## 11. Acceptance criteria (automated tests)

| Test | Given | When | Then |
| --- | --- | --- | --- |
| AC-68-01 | Module 3 open | Tick its action step with the note "Called two people" | Saved with the note; module 4 unlocks; note shown |
| AC-68-02 | A coach of the user's active cohort | Opens the user's module 3 | Completion shown; no note |
| AC-68-03 | A task due Wed of this week, no planned week | Open This week's plan | Listed |
| AC-68-04 | A task planned for next week, due this week | Open This week's plan | Not listed this week; listed next week |
| AC-68-05 | Planned week set to a Thursday | Save | Stored as that week's Monday |
| AC-68-06 | 10 tasks planned this week, 7 Completed | Open the weekly summary | "7 of 10 · 70%" (FR-05 AC) |
| AC-68-07 | No task planned this week | Open the weekly summary | "No tasks planned" |
| AC-68-08 | A partner In talks | Change the status to Agreed | One history row; the week's summary lists "In talks → Agreed" (FR-08 AC) |
| AC-68-09 | A partner | Edit only their email | No history row |
| AC-68-10 | A gap with no source | Link a helper | No longer "Source needed" |
| AC-68-11 | User B's partner | User A links it to a gap | 404 |
| AC-68-12 | A gap | Add as a partner | Partner created at To contact and linked; gap not "Source needed" |
| AC-68-13 | A closed gap with no source | Open the weekly summary | Not listed |
| AC-68-14 | Previous take 30 (Pursuer) | Retake with total 41 | "41 of 50, Achiever – up from Pursuer (+11)" |
| AC-68-15 | 12 users with known data | Open Growth metrics → Mentoring | BO-1 to BO-5 and the session median match; no names in the response |
| AC-68-16 | Plan-week reminder on, Monday at the morning hour | Reminder job runs | One reminder with the link to This week's plan; none on Tuesday |

## 12. Implementation phases

| Phase | Content | Requirements |
| --- | --- | --- |
| 1 – Must | V145–V148; action step note, task planned week, This week's plan, gap source links, partner status history, weekly summary additions | GM-FR-01, 02, 03, 04, 07, 08 |
| 2 – Should | Closed gaps, resource kind, tasks-done line on the chart, retake comparison | GM-FR-05, 06, 09, 10 |
| 3 – Should / Could | V149; Mentoring figures on Growth metrics (after V67 phase 3), plan-week reminder | GM-FR-11, 12 |

Each phase ends with `mvn verify` (line ≥ 94 %, branch ≥ 75 %), the full frontend suite with `--testTimeout=20000`, the
build, and the Sonar new-code gate. V68 phases 1 and 2 do not depend on V67. Phase 3 needs V67's report (GW-FR-14) and
reminder hours (GW-FR-13).

## 13. Risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| R-68-1 | Three weekly measures (task diligence %, planned steps done %, tasks done %) confuse users | Plain labels and one line each on what it counts (D-68-2); help text on the weekly summary |
| R-68-2 | Two ways to set a week (due date and planned week) | Planned week wins; with none, the due date decides (D-68-1); the plan view says which |
| R-68-3 | BO-3 is understated at first because older status changes were not recorded | Users who signed up before V68 are left out, and the report says so (GM-FR-11) |
| R-68-4 | Coaches read private notes | The note is left out of coach views and the AI context (GM-NFR-02) |

## 14. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-68-1 | Should This week's plan also show planned steps (V66) beside tasks? | Yes, as a folded "Steps planned this week" list under the tasks |
| Q-68-2 | Should ticking a task in This week's plan ask for minutes, as the Daily Log does? | No; keep one tick |
| Q-68-3 | Should "Add as a partner" also create a helper (D-38-2)? | No; the partner is enough, and the user can add a helper later |
| Q-68-4 | Is the 24-hour cap right for session time (D-68-7)? | Yes; review after the first month of data |
| Q-68-5 | Should the action step note be required? | No; optional (the BRD says "a short note", not a mandatory one) |

## Sign-off

| Name | Role | Decision | Date |
| --- | --- | --- | --- |
| | Sponsor | | |
| | Product owner | | |
| | Content and legal advisor | | |
| | Khmer reviewer | | |
