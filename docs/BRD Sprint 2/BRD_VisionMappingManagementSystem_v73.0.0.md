# Business Requirements Document

> **Document note:** BRD **V73.0.0** for the Vision Mapping Management System (VMS). It extends
> [BRD V72.1.0](BRD_VisionMappingManagementSystem_v72.1.0.md) (Claude can change the plan) and
> [BRD V72.0.0](BRD_VisionMappingManagementSystem_v72.0.0.md) (the Claude connector), which extend the consolidated
> baseline [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md) and
> [BRD V71.0.0](BRD_VisionMappingManagementSystem_v71.0.0.md). Everything in those documents stays in force unless a
> requirement below changes it.
>
> **Source:** the product owner's request of 19 Dec 2026: "write new BRD V73.0.0 so claude.ai can do the full job with
> my VPMS system". Checked against the code on `main` (commit `b8f97c7`, V72.1 pushed). Statements not found in the
> code are marked **Assumption**; missing facts are marked `[TBC]`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v73.0.0 · **Status:** Built in full on the proposed answers to Q-73-01 to Q-73-07 (20 Dec 2026); UAT ([UAT_V73.md](../UAT_V73.md)), Khmer review and sign-off pending ·
> **Date:** 19 Dec 2026

---

## 1. Executive Summary

After V72.1, Claude can read and change the plan tree: vision areas, dreams, goals, steps and tasks. It can plan a
timeline in one approval, keep obstacles, helpers, partners, messages, reviews and progress notes up to date, archive
and restore, and undo. A person still has to open VMS for almost everything around the plan: the daily flow, task
checklists and repeats, follow-ups and contact logs, milestones and habits, inner blockers, the Streamline review,
assessments, reports, journals and the Excel export.

V73.0.0 lets Claude **do the whole job a person does in VMS on their own plan**, with three exceptions kept on purpose:
account and security, admin and coach work, and permanent delete. It covers:

- **The daily and weekly rhythm:** Today and its order, taking items off Today, Catch up, Close the day, the week plan,
  reviews that are due, follow-ups that are due, and snoozes.
- **Everything around a task:** checklist, repeat rule, history, contact log, follow-ups, and the blocker analysis.
- **Everything around a dream:** milestones, habits and check-ins, goal synergy links, plan status, review rhythm and
  inner blockers.
- **Insight:** the dashboard, progress, insights, plan checklist, Streamline results, management report rows,
  strengths and work-style profiles.
- **Guided work:** run a Streamline review, fill in assessments, prepare and finalise a saved report, and move through
  the learning modules.
- **Private reflections, only behind their own consent:** fear and attitude journals, gratitude, Daily Log
  reflections and the growth logs. This is a new, unticked choice on the consent page (Q-72.1-05 answered).
- **Files:** a one-time download link for the Excel export and for a report's PDF.

To keep Claude choosing the right tool, V73 does **not** add one tool per record kind. It adds a small set of
kind-based tools (`list_records`, `get_record`, `add_record`, `update_record`, `run_action`) driven by a catalogue
(D-73-01). The total tool list stays under 55.

---

## 2. Project Background

### Current state (checked in the code, 19 Dec 2026)

| Area | Reachable from Claude after V72.1 |
|---|---|
| Plan tree | Read, add, edit, reorder, move, progress, start dates, preview and apply, shift dates, date problems, archive, restore, undo |
| Supporting records | Obstacles (add, edit), helpers and links, partners, messages (draft, edit, mark sent), reviews, progress notes |
| Today | `get_today` and `add_to_today` only. Taking an item off Today, reordering it, Catch up and Close the day need the app |
| Scopes | `plan.read`, `plan.write`, `plan.archive`, `offline_access` |
| Tools | 44 (core 15, plan edit 9, timeline 4, records 12, archive and undo 4) |

### App features Claude cannot reach today

Taken from the backend controllers on `b8f97c7`.

| Group | Controllers (app features) |
|---|---|
| Daily and weekly | `DailyPlan` (Today order, take off), `WeekPlan`, `DueReview`, `ReviewRhythm`, `FollowUpsDue` (with snoozes), `DailyLog` (top three, next dream step, Close the day) |
| Task extras | `TaskChecklist`, `TaskRepeatRule`, `TaskHistory`, `ContactLog`, `FollowUp`, `Block` (analyse and define blocking, V28), `BlockedTask` (blocked without an obstacle) |
| Dream extras | `Milestone`, `Habit` (with daily checks), `GoalSynergyLink`, `PlanStatus` ("nothing needed"), `InnerBlocker`, `InnerBlockerCheckin`, `StrengthsProfile` |
| Partners and messages | `IdealPartnerProfile`, `PartnerStageHistory`, `MessageSend` (the "I sent it" story), `ObstacleStory` |
| Insight | `Dashboard`, `ProgressMetrics`, `Insight`, `StreamlineResults`, `ManagementReport`, `WorkStyleProfile`, `GrowthSummary`, `GrowthMetrics` |
| Guided work | `StreamlineReview`, `SelfAssessmentItem`, `ChainAssessment`, `GrowthAssessment`, `SavedReport`, `LearningModule`, `ModuleJourney` |
| Private reflections | `FearEntry`, `AttitudeCheckIn`, `GratitudeEntry`, `DailyLog` reflections, `GrowthLog` (goal gaps, setbacks, criticism, character, relationship entries) |
| Files and sharing | `Excel` (import, export), `SavedReport` exports, `PlanShare`, `PublicReport` |
| Kept out on purpose | `Account*`, `Auth`, `GoogleSignIn`, `SignInMethods`, `TwoFactor*`, `TrustedDevice`, `StepUp`, `SecurityAccess`, `SecurityLog`, `Admin*`, `Role`, `Permission`, `Cohort*`, `Coach*` actions, `UiTextAdmin`, `LearningModuleAdmin`, `AiAdmin`, `AiSettings`, `AppearancePreference`, `TodayPreferences` |

### Problems addressed

| # | Problem |
|---|---|
| P-01 | Claude can put an item on Today but cannot take it off or change the order, so a daily plan made in chat goes stale |
| P-02 | Catch up and Close the day, the two daily rituals of V71, still need the app |
| P-03 | Task checklists, repeat rules, contact logs and follow-ups, which most tasks use, cannot be kept up to date from Claude |
| P-04 | Weekly and monthly reviews in Claude cannot see the dashboard, insights or Streamline results, so Claude reviews with half the picture |
| P-05 | The Streamline review and the assessments are guided step by step in the app; Claude could guide them in conversation but cannot save the answers |
| P-06 | A person who wants Claude to help with fears, gratitude or setbacks has to copy the text in by hand; there is no consented path |
| P-07 | A report or Excel export made with Claude's help still has to be downloaded from the app |
| P-08 | Adding one tool per record kind would push the list past 100 tools, and Claude would pick the wrong one more often |

---

## 3. Business Objectives

### Short-term Goals

1. A person can run a full day (morning Today, Catch up, updates during the day, Close the day) and a full weekly
   review in claude.ai without opening VMS.
2. Every app feature on the person's own plan, other than the ones kept out in section 4, is reachable from Claude at
   the same level as in the app: read where the app reads, change where the app changes.
3. Private reflections reach Claude only after a separate, explicit choice, and that choice can be withdrawn at once.

### Long-term Goals

1. Every new VMS feature ships with its catalogue entry, so the connector never falls behind the app (BR-73-06).
2. Claude becomes the main way some people use VMS, with the app as the place to look at the plan and change
   settings.

---

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- A **record catalogue** and kind-based tools for every record kind in section 2 except those kept out.
- Today and daily flow tools: take off Today, reorder Today, Catch up, Close the day.
- Actions that are not a plain edit (for example "complete a Streamline stage", "finalise a report", "snooze a
  follow-up") through one `run_action` tool, listed per kind in the catalogue.
- A new scope `reflections` for private reflections, with its own consent box and its own Disconnect switch.
- One-time download links for the Excel export and saved report exports.
- MCP prompts (templates in Claude's prompt menu) for the daily plan, Close the day, the weekly review and the
  monthly review.
- Undo and the change list for every new write.
- Consent page, Connected apps, help page, docs and Khmer text.

**Out of scope (kept out on purpose)**

- Account, password, sign-in methods, two-step sign-in, trusted devices, sessions and security log.
- Admin, user management, roles and permissions, cohorts, UI text admin, learning module admin, AI admin.
- Coach actions, and any other person's data. A coach's comments on the person's **own** plan are readable
  (FR-73-09), because the person can read them in the app.
- Settings: appearance, interface style, fonts, Today preferences, reminders, AI settings and AI consent.
- Permanent delete of anything (BR-72.1-02 stays).
- The dream commitment pledge (Q-72.1-06 stays: no).
- Excel **import**, share links and public reports (Q-73-04, Q-73-05).
- The app's own AI features (Get help assistant, Streamline AI, Dream Coach, page assistant): Claude does this work
  itself in the conversation.

### Project Deliverables

| # | Deliverable |
|---|---|
| 1 | Record catalogue, kind-based tools and `run_action` (phase 1) |
| 2 | Today and daily flow, task extras and dream extras through the catalogue (phase 2) |
| 3 | Insight read kinds and MCP prompts (phase 3) |
| 4 | Guided work: Streamline review, assessments, saved reports, learning journey (phase 4) |
| 5 | `reflections` scope, consent box and reflection kinds (phase 5) |
| 6 | One-time download links for exports (phase 6) |
| 7 | Consent page, Connected apps, help page and Khmer drafts; feature coverage table in the help page |
| 8 | Flow tests per phase, access sweep per kind, catalogue completeness test; coverage gate kept |
| 9 | `docs/API.md`, `USER_GUIDE.md`, `SECURITY.md`, `THREAT_MODEL.md` section 8 and `docs/UAT_V73.md` |

---

## 5. Assumptions & Constraints

### Assumptions

| ID | Assumption |
|---|---|
| A-01 | Every feature in scope already has an owner-scoped service used by the app; V73 adds no business rule, only a way for Claude to call it |
| A-02 | Each record kind's request DTO can be built by merging the fields Claude sends into the current record (the `McpRecordMerge` method of V72.1), so one `update_record` tool can serve every kind |
| A-03 | claude.ai supports MCP prompts and shows them in its prompt menu **Assumption** `[TBC]`; if not, FR-73-18 falls back to text in the help page |
| A-04 | claude.ai opens a link Claude returns, so a short-lived download link works as a file hand-off **Assumption** |
| A-05 | V72.1 UAT (`docs/UAT_V72_1.md`) passes before V73 phase 1 starts, so V73 builds on a tested base |

### Constraints

- Same transport, sign-in, limits and approval in Claude as V72.0.0 and V72.1.0.
- Every write runs through the existing service methods. No new rule may be enforced only in the connector.
- No new call from VMS to Claude or Anthropic; the app's AI budget is not used.
- Spring Boot 3.5, Java 17, PostgreSQL, Flyway (next migration after V156), `-Werror`, BRD 33 controller rules for
  any new `/api/v1` endpoint.

---

## 6. Functional Requirements

### 6.1 Phase 1: Record catalogue and kind-based tools

| ID | Requirement | Priority |
|---|---|---|
| FR-73-01 | A **record catalogue** on the server lists, for each record kind: its name (for example `milestone`), label, code prefix if any, parent kind, the scope needed to read and to change it, the fields Claude may read, the fields Claude may set (with types and allowed values), and its actions. The catalogue is built from code, not typed by hand per release. | Must |
| FR-73-02 | `describe_kinds` (read): returns the catalogue for the kinds the connection may use, so Claude can learn a kind's fields before using it. | Must |
| FR-73-03 | `list_records` (read): `kind`, optional `parent` (a code or ID), optional `status`, `include_archived`, and `limit` (at most 50). Returns a short summary of each record. | Must |
| FR-73-04 | `get_record` (read): `kind` and `id` or code. Returns the fields the catalogue allows. | Must |
| FR-73-05 | `add_record` and `update_record` (write): `kind`, `parent` where needed, and a `fields` object. Unknown fields and fields Claude may not set are refused, naming them. Each update changes only the fields sent and answers the before and after values (as V72.1). | Must |
| FR-73-06 | `run_action` (write, or archive where the catalogue says so): `kind`, `id` and `action`, plus the action's inputs. Actions are named in the catalogue, for example `snooze`, `complete_stage`, `finalize`, `check_in`. | Must |
| FR-73-07 | The V72.1 tools stay. Kinds they already cover (dream, goal, step, task, obstacle, helper, partner, message, review, progress note) are also in the catalogue for `list_records` and `get_record`, but their writes keep going through the V72.1 tools, so there is one way to change each kind. | Must |
| FR-73-08 | Every write through the catalogue is recorded in `connector_changes` with before and after values, and can be undone for 7 days by `undo_change` and in Connected apps, as in V72.1. Actions that cannot be reversed (for example `finalize` on a report) are marked in the catalogue and refused by undo with the reason. | Must |
| FR-73-09 | Read kinds with no write: coach comments on the person's own plan (`CoachComment`, read and mark read), task history and activity, partner stage history, obstacle story, message story. | Should |

### 6.2 Phase 2: The day, the task and the dream

| ID | Requirement | Priority |
|---|---|---|
| FR-73-10 | **Today:** `remove_from_today`, and `reorder_today` (the full order of Today's items). The 3-item limit stays. Catch up: `catch_up` returns what the app's Catch up shows, and its actions (`move_to_today`, `reschedule`, `mark_done`, `let_go`) run through `run_action`. | Must |
| FR-73-11 | **Close the day:** `close_day` saves the V71 three parts (what moved, what is next tomorrow, top three for tomorrow) except the private reflection text, which needs `reflections` (FR-73-24). | Must |
| FR-73-12 | **Week plan, due reviews and review rhythm:** read the week plan and change it; list the reviews that are due; read and set a dream's review rhythm. | Should |
| FR-73-13 | **Follow-ups:** list follow-ups that are due, add a follow-up, mark it done, and snooze or un-snooze it. | Must |
| FR-73-14 | **Task extras:** read and replace a task's checklist (and tick items); read, set and clear a repeat rule; add and remove contact log entries; run the blocker analysis of V28 (`Block`) and list blocked work with no obstacle. | Must |
| FR-73-15 | **Dream extras:** milestones (add, archive, restore); habits (add, edit, check or uncheck a day, archive, restore); goal synergy links (add, remove); plan status (set, and "nothing needed"); inner blockers (add, edit, status, archive, restore) and the inner blocker check-in; strengths snapshot. | Should |
| FR-73-16 | **Partners:** ideal partner profiles (add, edit, archive, restore); the "I sent it" message flow of V48 (`MessageSend`) through `run_action`. | Should |

### 6.3 Phase 3: Insight and prompts

| ID | Requirement | Priority |
|---|---|---|
| FR-73-17 | Read tools or read kinds for: the dashboard summary, progress metrics, insights, the plan checklist (V35, V54), Streamline results, management report rows (V50), work-style profile and partner balance, growth summary and metrics. Numbers are the same as the app shows. | Must |
| FR-73-18 | MCP **prompts**: `plan_my_day`, `close_my_day`, `weekly_review`, `monthly_review`, `plan_12_months`. Each prompt tells Claude which tools to read first, what to ask the person, and to preview before saving. The question lists follow CLAUDE.md (daily, weekly, monthly review questions). | Should |

### 6.4 Phase 4: Guided work

| ID | Requirement | Priority |
|---|---|---|
| FR-73-19 | **Streamline review** (V27, V45, V46): start a review, list candidates, add or dismiss items, record each stage's answers (question, delete, simplify, speed up, automate), complete a stage, abandon or cancel, and read the summary. The app's stage order and rules apply. Claude does the thinking itself; the app's Streamline AI is not called. | Should |
| FR-73-20 | **Assessments:** self-assessment items (add, edit, archive, restore, cover), the chain assessment answers, profile assessments and chain full checks (V65, V66). The score rules are the app's. | Should |
| FR-73-21 | **Saved reports** (V51): create a draft from a template or series, set the period and sections, write the commentary, preview, finalise, copy, archive and restore. Finalise is marked as not undoable (FR-73-08). Sharing a report with a coach stays in the app. | Should |
| FR-73-22 | **Learning journey:** read the next module and the journey; mark a module's progress and notes as the app does. | Could |

### 6.5 Phase 5: Private reflections (`reflections` scope)

| ID | Requirement | Priority |
|---|---|---|
| FR-73-23 | A new scope `reflections`, shown on the consent page as a fourth box, unticked, in its own section below the plan boxes: "Read and write my private reflections". The text explains in plain words that these entries are sent to Anthropic when Claude reads them. It can be ticked without `plan.write`. | Must |
| FR-73-24 | With `reflections`, Claude can list, read, add and edit: fear journal entries, attitude check-ins, gratitude entries, Daily Log reflections (including the Close the day reflection), goal gaps, setbacks, character entries and relationship entries; and archive or restore them when `plan.archive` is also granted. | Must |
| FR-73-25 | **Criticism entries** and obstacle conflict notes stay out even with `reflections`, because they name other people (BR-72-04 kept for them). | Must |
| FR-73-26 | The person's existing AI consent for journals (V9) also applies: if it is off in the app, reflection kinds answer "Turn on sharing journals with AI in Settings first" and nothing is read. | Must |
| FR-73-27 | Account → Connected apps shows "Can read your private reflections" on the app and a switch to **stop sharing reflections** without disconnecting. Turning it off removes the scope from every token of that connection at once. | Must |
| FR-73-28 | Reflection text is never stored in `connector_changes`. Undo for a reflection keeps a reference and a hash, and restores from the entry's own previous version **Assumption**; if the app keeps no previous version, reflection edits are marked not undoable and Claude says so before saving (Q-73-02). | Must |

### 6.6 Phase 6: Files

| ID | Requirement | Priority |
|---|---|---|
| FR-73-29 | `export_workbook` (read): makes the Excel export of the person's plan (CLAUDE.md sheets) and returns a one-time download link, valid 10 minutes, that works once without signing in. The original workbook is never touched. | Should |
| FR-73-30 | `export_report` (read): the same for a saved report's PDF or Excel export (V51). | Could |
| FR-73-31 | A download link is a random 256-bit token stored as SHA-256, bound to the person and the file, and deleted after use or expiry. It is listed in the security log. | Must |

### 6.7 Consent, help and visibility

| ID | Requirement | Priority |
|---|---|---|
| FR-73-32 | The consent page groups the choices: **Your plan** (read always; add and change; archive and restore) and **Your private reflections** (FR-73-23). Each says what it allows in one line. | Must |
| FR-73-33 | Existing connections get the new plan tools at once under their current scopes (as Q-72.1-01). `reflections` needs connecting again; Connected apps says so. | Must |
| FR-73-34 | The help page shows a **coverage table**: each part of VMS and whether Claude can read it, change it, or not reach it, and why. It is built from the catalogue so it stays true. | Should |
| FR-73-35 | New prompts on the help page: "Plan my day", "Close my day", "Do my weekly review", "Run a Streamline review on my health dream", "Export my plan to Excel". | Should |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-73-01 | Security | Every kind and action goes through the owner-scoped services. A catalogue completeness test fails the build if a kind lacks an access sweep case (user A cannot list, read, add under, change, act on or undo user B's record). |
| NFR-73-02 | Tool clarity | The tool list stays under 55 tools. Each kind-based tool's description says when to use a V72.1 tool instead. `describe_kinds` answers under 8 KB for all kinds together. |
| NFR-73-03 | Performance | Read tools within 800 ms (p95); `export_workbook` within 5 s (p95) for a plan of 1,000 items. |
| NFR-73-04 | Privacy | Reflection kinds need `reflections` **and** the V9 journal AI consent. Criticism and conflict text never leave VMS through the connector. Reflection text is never logged or kept in the change store. |
| NFR-73-05 | Limits | Existing 60 calls a minute and 2,000 a day. 10 exports an hour per person. Download links: 10 minutes, one use. |
| NFR-73-06 | Testing | Backend line coverage ≥ 94% and branch ≥ 75%; Sonar new-code gate; ControllerRulesTest, AccessControlSweepTests, RecordCopiesTest, EffectiveJavaRulesTest and AccountAndProgressFlowTests pass; one flow test per phase, including a full day (AC-73-01) and a weekly review (AC-73-03). |
| NFR-73-07 | Language | Consent page, Connected apps, help page and coverage table in Khmer, with rows in `docs/km-review-v73.csv`. |
| NFR-73-08 | Maintainability | Adding a record kind to the connector means adding one catalogue entry with its service calls; no change to `McpServer` or the tool list. |

### Business rules

| ID | Rule |
|---|---|
| BR-73-01 | Claude can do through the connector what the person can do in the app on their own data, and nothing more (extends BR-72.1-01). |
| BR-73-02 | Account, security, admin, coach actions, settings and permanent delete are never reachable through the connector. |
| BR-73-03 | Private reflections need their own scope and the person's journal AI consent; either one being off stops all access to them at once. |
| BR-73-04 | Criticism entries and conflict notes stay out of the connector in all cases. |
| BR-73-05 | All app rules apply unchanged (Today holds 3, Blocked needs a reason, goal completion, complex steps, Streamline stage order, report finalisation). |
| BR-73-06 | A new feature in a later BRD states its connector coverage (a catalogue entry, read only, or out with a reason). |

### Decisions

| ID | Decision |
|---|---|
| D-73-01 | New record kinds are served by a catalogue and five kind-based tools, not one tool per kind, to keep the tool list small enough for Claude to choose well. |
| D-73-02 | The V72.1 tools stay as they are; the catalogue adds reads for their kinds but not a second way to change them. |
| D-73-03 | Private reflections get their own scope instead of riding on `plan.read`, because they are the most sensitive data in VMS. |
| D-73-04 | (While building, 20 Dec 2026.) Undoing an added record that cannot be archived (a follow-up, a contact log entry, a synergy link) uses the app's own removal. |
| D-73-05 | (While building.) One `set_today` tool takes the whole ordered Focus, up to 3. It covers `remove_from_today` and `reorder_today` (FR-73-10) with one tool less. |
| D-73-06 | (While building.) Catch up is the `catch_up` view of `get_insight`, not a tool of its own, so the tool list stays at 54 (NFR-73-02). `describe_kinds` without a kind answers a short index; with a kind, the full fields, so the answer stays under 8 KB. |

### Open questions

| ID | Question | Proposed answer |
|---|---|---|
| Q-73-01 | Should `reflections` be offered at all? | Yes, behind its own unticked box and the V9 journal consent, with a switch to stop it in Connected apps. People already paste this text into Claude by hand; a consented path is safer. |
| Q-73-02 | Edits to reflections: undoable or not? | Undoable only if the app keeps the previous text; otherwise mark them not undoable and have Claude say so before saving. Check the journal tables before building phase 5. |
| Q-73-03 | Should Claude run the Streamline review and assessments, or only read the results? | Run them. The app's guided screens are a conversation already; Claude can ask the same questions. |
| Q-73-04 | Should Excel import be offered through Claude? | No. Import replaces many records from a file and needs the app's import summary screen. Export only. |
| Q-73-05 | Should Claude make plan share links or public reports? | No. A share link shows the plan to people outside VMS; that decision stays in the app. |
| Q-73-06 | Should a coach be able to connect Claude to read their participants? | No, not in V73. Coach access to other people's data stays in the app, where every request is checked (CLAUDE.md rule 14). A later BRD may add it with its own scope. |
| Q-73-07 | Should Today preferences and reminder settings be reachable? | No. They are settings, like appearance. |

---

## 8. User Acceptance Criteria

| ID | Scenario | Expected |
|---|---|---|
| AC-73-01 | In claude.ai, use the "Plan my day" prompt in the morning; during the day "Tick the first two checklist items on T-045" and "Log that I called Dara about the venue"; in the evening use "Close my day" | Today is set and ordered; T-045's checklist and contact log show the changes; Close the day is saved in VMS without opening the app |
| AC-73-02 | "Take T-012 off Today and put T-020 first" | Today shows T-020 first and no T-012; the 3-item limit is kept |
| AC-73-03 | "Do my weekly review" | Claude reads the dashboard, late and blocked work, follow-ups due and insights, asks the CLAUDE.md weekly questions, and saves a weekly review after the person agrees |
| AC-73-04 | "Snooze the follow-up with P-002 until Monday" | The follow-up is snoozed to Monday in VMS |
| AC-73-05 | "Make T-030 repeat every Friday" | The repeat rule is set; the app shows it |
| AC-73-06 | "Add a milestone *First draft done* to my research dream on 31 March" and "I did my reading habit today" | The milestone and the habit check appear in VMS |
| AC-73-07 | "Run a Streamline review on my health dream" | Claude goes through each stage, saves the answers, and the review's summary in VMS matches |
| AC-73-08 | "Prepare my December report and finalise it" | A draft report is made and filled; before finalising, Claude says it cannot be undone; after approval it is final in VMS |
| AC-73-09 | Connected without `reflections`: "What did I write in my fear journal?" | Refused: Claude may not read private reflections; connect again and tick the box |
| AC-73-10 | With `reflections` but journal AI consent off in the app | Refused with "Turn on sharing journals with AI in Settings first" |
| AC-73-11 | With `reflections` and consent on: "Add a gratitude note: my sister helped with the children" | The entry is in VMS; the change list shows it without its text |
| AC-73-12 | With `reflections`: "Show my criticism entries" | Refused: criticism entries stay in the app |
| AC-73-13 | Account → Connected apps → stop sharing reflections → ask for a fear journal entry | Refused at once, without disconnecting; plan tools still work |
| AC-73-14 | "Export my plan to Excel" | Claude gives a link; it downloads the workbook once; a second try fails; the link fails after 10 minutes |
| AC-73-15 | User A asks to read, change, act on or export user B's milestone, habit, report or reflection | Not found; nothing changes |
| AC-73-16 | Ask Claude to change the password, a role, two-step sign-in or appearance, or to delete an item for good | Claude has no tool for it and says it must be done in the app |
| AC-73-17 | The help page coverage table | Every part of VMS is listed as change, read or out, with the reason, in English and Khmer |
| AC-73-18 | CI on the V73 commit | Backend verify (coverage ≥ 94% lines, ≥ 75% branches), frontend tests and build, Sonar gate all pass |

---

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Content | Requirements | Estimate |
|---|---|---|---|
| 0 | Run V72.1 UAT in claude.ai and fix what it finds | `docs/UAT_V72_1.md` | `[TBC]` |
| 1 | Record catalogue, `describe_kinds`, `list_records`, `get_record`, `add_record`, `update_record`, `run_action`, undo for catalogue writes, completeness test | FR-73-01 to 09 | 2 days |
| 2 | Today, Catch up, Close the day, week plan, due reviews, follow-ups, task extras, dream extras, partner extras | FR-73-10 to 16 | 2 days |
| 3 | Insight reads and MCP prompts | FR-73-17, 18 | 1 day |
| 4 | Streamline review, assessments, saved reports, learning journey | FR-73-19 to 22 | 2 days |
| 5 | `reflections` scope, consent box, Connected apps switch, reflection kinds | FR-73-23 to 28 | 1.5 days |
| 6 | Export download links | FR-73-29 to 31 | 1 day |
| 7 | Consent page grouping, help page coverage table and prompts, docs, Khmer | FR-73-32 to 35 | 1 day |
| UAT | Run `docs/UAT_V73.md` in claude.ai, starting with a full day | AC-73-01 to 18 | `[TBC]` |

Each phase ships on its own. After phase 2, a person can run their day from Claude. After phase 3, Claude can run a
weekly review with the full picture.

---

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-73-01 | Kind-based tools are harder for Claude to use than named ones | Medium | Medium | `describe_kinds` with examples; prompts that name the kinds; clear errors listing allowed fields and actions; flow tests with realistic prompts |
| R-73-02 | Private reflections reach Anthropic when the person did not mean it | Low | High | Separate unticked scope, V9 consent also needed, plain-words warning, switch to stop at once, criticism and conflict always out |
| R-73-03 | A download link leaks | Low | Medium | 10 minutes, one use, bound to the person, hashed, logged |
| R-73-04 | A catalogue entry exposes a field it should not | Low | High | Fields Claude may read and set are listed per kind, not taken from the whole DTO; a test checks no BR-72-04 field is in the catalogue |
| R-73-05 | The connector drifts behind the app as features are added | Medium | Medium | BR-73-06; coverage table built from the catalogue; completeness test |
| R-73-06 | A Streamline review or report finalised by mistake | Low | Medium | Claude asks before each write; finalise and complete-stage are named in the approval; not-undoable actions are flagged before saving |

---

## 11. Project Team

### Project Team Structure

| Role | Name | Responsibility |
|---|---|---|
| Product Owner | `[TBC]` | Answers Q-73-01 to 07; runs UAT |
| Developer | Claude Code | Builds phases 1 to 7, tests and documents |
| Security reviewer | `[TBC]` | Reviews the `reflections` scope, download links and the threat model update |
| Khmer reviewer | `[TBC]` | Reviews `docs/km-review-v73.csv` |

### Stakeholders

| Stakeholder | Interest |
|---|---|
| VMS users who plan in Claude | Run their day, week and reviews from a conversation |
| Users who keep journals | Get help with reflections only when they choose to |
| Coaches | No change; coach access stays in VMS |
| Admins | Can still turn the connector off; new events in the security log |

---

## 12. Project Sign Off Sheet

### Signatories

| Role | Name | Signature | Date |
|---|---|---|---|
| Product Owner | `[TBC]` | | |
| Security reviewer | `[TBC]` | | |

### Deliverables Accepted

`[TBC]`: deliverables 1 to 9, to be ticked after UAT.

### User Acceptance Criteria Met

`[TBC]`: AC-73-01 to 18, to be ticked after UAT.
