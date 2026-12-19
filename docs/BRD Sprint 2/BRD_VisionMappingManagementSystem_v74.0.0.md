# Business Requirements Document

> **Document note:** BRD **V74.0.0** for the Vision Mapping Management System (VMS). It extends
> [BRD V73.0.0](BRD_VisionMappingManagementSystem_v73.0.0.md) (Claude can use all of VMS),
> [BRD V72.1.0](BRD_VisionMappingManagementSystem_v72.1.0.md) (Claude can change the plan) and
> [BRD V72.0.0](BRD_VisionMappingManagementSystem_v72.0.0.md) (the Claude connector), on top of the consolidated
> baseline [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md) and
> [BRD V71.0.0](BRD_VisionMappingManagementSystem_v71.0.0.md). Everything in those documents stays in force unless a
> requirement below changes it.
>
> **Source:** the product owner's request of 20 Dec 2026: "write BRD 74 to fill the requirements that V73 and V72
> didn't have, and give claude.ai more ways to work with the other functions of the VPMS system". Checked against the
> code on `main` (commit `6f43ce0`, V73 pushed). Statements not found in the code are marked **Assumption**; missing
> facts are marked `[TBC]`.
>
> **Update (20 Dec 2026, revision 2):** at the product owner's request, phase 7 adds full connector coverage of the
> three growth systems built in V66 to V69: **wisdom-based management** (V67), **super-achiever management** (V68) and
> the **dream conversion system** (V69). Sources: the three BRDs in `docs/Steven K Scott/`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v74.0.0 · **Status:** Built in full, phases 0 to 7, on the proposed answers to Q-74-01 to Q-74-12 (20 Dec 2026); awaiting UAT, the Khmer review and sign-off ·
> **Date:** 20 Dec 2026

---

## 1. Executive Summary

V72 to V73 gave Claude 54 tools, a record catalogue of 32 kinds, a `reflections` scope, 4 prompts and one-time
download links. Claude can now read and change almost every record a person keeps in VMS.

What is still missing falls into four groups:

1. **Gaps left inside V73:** the `plan_12_months` prompt (FR-73-18) was never built; the claude.ai connector used for
   this review still lists only the V72.1 tools, so V73 has not reached claude.ai yet; and V73 left several app
   features with no connector path at all (section 2).
2. **Features V73 kept out on purpose that can now come in safely:** bringing a plan in from outside (instead of the
   Excel import screen), plan share links, the full-account export, issue reports, guiding verses, and a read-only
   view of Today preferences.
3. **The method itself is not available to Claude.** The app checks a dream against the Dream Coach rules, suggests a
   partner type from an obstacle type, ranks obstacles and drafts, and finds helper and partner matches. Claude cannot
   ask for any of these, so it coaches by guesswork and can disagree with the app.
4. **Claude cannot combine VMS with the rest of claude.ai.** There is no calendar file for a calendar connector, no
   email-ready message for an email connector, no MCP resources a claude.ai Project can keep, no search across every
   kind, and no "what changed since we last spoke" view.

5. **The three growth systems are only half reachable.** Claude can read the weekly and monthly growth summaries,
   run the six-chain assessment and the 15 mentoring sessions, and keep character, relationship, setback and goal-gap
   entries. It cannot take the achiever profile assessment or the 18-question chain check, work a chain-cutting plan
   week by week, record a passion check, update the monthly vision and focus, rate the top three for diligence, add a
   backup path to a step, or read the next dream step. Goal gaps, which those systems treat as plan items, sit behind
   the private `reflections` permission, and the criticism log is out completely.

V74.0.0 fills those five groups **without adding a single tool** (D-74-01). The tool list stays at 54. New reach
comes from new catalogue kinds, new `get_insight` views, new `export_file` choices, wider `find_items` and
`preview_plan_changes`, and three MCP features VMS does not serve yet: **resources**, **more prompts** and **argument
completion**.

---

## 2. Project Background

### Current state (checked in the code, 20 Dec 2026)

| Area | After V73 (`6f43ce0`) |
|---|---|
| Tools | 54 (test `ClaudeConnectorV73FlowTests` fails at 55) |
| Catalogue kinds | 24 day, task, dream, guided and partner kinds + 8 reflection kinds; the 9 V72.1 kinds read through `McpKind` |
| `get_insight` views | catch_up, dashboard, progress, insights, plan_status, streamline_results, management_report, saved_report, work_style, partner_balance, growth_dashboard, weekly_summary, monthly_summary, daily_log, learning_journey, next_module, profile_assessment, chain_plans, chain_full_check |
| `export_file` | workbook (xlsx), report (pdf or excel) |
| `find_items` | goals, steps and tasks only |
| `preview_plan_changes` | plan tree items only (vision area to task) |
| MCP methods served | `initialize`, `ping`, `tools/list`, `tools/call`, `prompts/list`, `prompts/get` |
| Prompts | `plan_my_day`, `close_my_day`, `weekly_review`, `monthly_review` |
| Tool output | Text only; no `outputSchema` or `structuredContent` |
| Scopes | `plan.read`, `plan.write`, `plan.archive`, `reflections`, `offline_access` |
| Last migration | V157 (`connector_downloads`) |

### App features Claude still cannot reach

Taken from the backend controllers on `6f43ce0`.

| Feature | Controller | V73 position | V74 proposal |
|---|---|---|---|
| Obstacle priority, helper matches, partner matches | `ObstacleSupport` | not mentioned | `get_insight` views (FR-74-06, FR-74-07) |
| Draft priority, follow-ups due for messages | `CommunicationSupport` | not mentioned | `get_insight` view (FR-74-07) |
| Guiding verses (own words, area, "of the day") | `Verse` | not mentioned | catalogue kind (FR-74-12) |
| Issue reports (own) | `IssueReport` | not mentioned | catalogue kind (FR-74-13) |
| Full-account export (CSV zip, PDF) | `AccountFiles` | not mentioned | `export_file` (FR-74-19) |
| Plan share links | `PlanShare` | out (Q-73-05) | list and revoke; create behind a new scope (FR-74-14, Q-74-02) |
| Excel import | `Excel` | out (Q-73-04) | not the file upload: an outside plan comes in through preview and apply (FR-74-10) |
| Today preferences | `TodayPreferences` | out (Q-73-07) | read only (FR-74-15) |
| Dream Coach save gate R-01 to R-08, partner type from obstacle type | Dream Coach and obstacle services | Claude "does the thinking itself" | the rules served as a check and as resources (FR-74-04, FR-74-22) |
| App AI drafts (`AiDaily`, `AiPlan`, `ObstacleHelp`, `CommunicationHelp`, `WorkStyleHelp`) | AI controllers | out | stays out (they spend the app's AI budget); their question lists become resources |

### Problems addressed

| # | Problem |
|---|---|
| P-01 | V73's tools have not reached claude.ai, and the 12-month planning prompt V73 promised does not exist |
| P-02 | Claude cannot check a dream, goal or step against the same rules the app uses, so it may call a dream "clear" that the app's save gate refuses |
| P-03 | Claude cannot see which obstacle matters most or which helper or partner fits it, so getting unstuck in chat is weaker than in the app |
| P-04 | A plan written elsewhere (notes, a spreadsheet the person pastes, another app) has to be typed in item by item, or uploaded in the app |
| P-05 | `find_items` cannot find a partner, obstacle, helper, milestone or habit by name, so Claude must list whole kinds to find one code |
| P-06 | Claude cannot hand dated work to a calendar connector or a message to an email connector in a form they accept |
| P-07 | Each conversation starts blind: Claude cannot ask what changed in VMS since a date, including changes made in the app |
| P-08 | Claude has no stable reference to the VMS method (hierarchy, coaching questions, review questions), so its coaching drifts between chats |
| P-09 | Text-only tool answers make Claude re-read long tables; structured answers would cut errors on large plans |
| P-10 | The tool list is at 54 of 55; adding one tool per new feature is no longer possible |
| P-11 | A person following the wisdom routine, the super-achiever session path or the dream conversion chain plans has to open VMS for half of each day's and week's steps (section 6.7) |
| P-12 | Know-how and resource gaps are plan items in the super-achiever and dream conversion systems, yet Claude can see them only with the `reflections` permission |

---

## 3. Business Objectives

### Short-term Goals

1. Every V73 requirement that was promised but not delivered is delivered, and V73 is live in claude.ai.
2. Claude coaches with the app's own rules: the same dream check, the same partner-type suggestion, the same
   priorities and matches.
3. Claude can work across claude.ai: put VMS dates in a calendar, turn a VMS message into an email draft, keep the
   method in a Project, and bring an outside plan into VMS in one approval.
4. Every functional requirement of the three growth system BRDs that VMS has built can be done from Claude, or is
   listed as out with its reason (section 6.7).

### Long-term Goals

1. The connector grows without growing the tool list: every later feature lands as a kind, a view, a resource or a
   prompt (extends BR-73-06).
2. A person can start any conversation with "what's changed?" and get a true answer.

---

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Phase 0: put V73 live in claude.ai and build the missing `plan_12_months` prompt.
- New catalogue kinds: `verse`, `issue_report`, `plan_share`, `today_preferences` (read only), `vision_area`
  and `progress_note` reads in the catalogue.
- New `get_insight` views: `check_item`, `support_match`, `priorities`, `changes_since`, `calendar`.
- Wider `find_items` (every kind the connection may read) and wider `preview_plan_changes` / `apply_plan_changes`
  (catalogue kinds and an outside plan).
- New `export_file` choices: `calendar` (.ics) and `account` (CSV zip or PDF).
- MCP resources, resource templates, more prompts and argument completion.
- Structured tool output for the main read tools.
- A new scope `sharing` for creating plan share links.
- Phase 7: full coverage of wisdom-based management, super-achiever management and the dream conversion system
  (section 6.7): new kinds, actions, views, prompts and resources, and the scope moves of D-74-04.
- Consent page, Connected apps, help page coverage table, docs and Khmer text.

**Out of scope (kept out)**

- Account, security, sign-in, two-step sign-in, admin, roles, cohorts, settings other than reading Today preferences
  (BR-73-02 stays).
- Permanent delete (BR-72.1-02 stays). Undoing a just-made issue report or verse uses the app's own removal, as
  D-73-04.
- The Excel **file upload** and its import summary screen (Q-73-04 stays for the file itself).
- The app's AI features. VMS never calls Anthropic for the connector; the app's AI budget is not touched.
- Coach access through the connector (Q-73-06 stays; see Q-74-05).
- VMS sending email or calendar invites itself. Claude may use the person's own claude.ai connectors for that; VMS
  only provides the content.
- Public report links (`PublicReport`) stay app-only.
- Growth reminders (daily routine, plan-week, weekly review) and the growth settings (hide wisdom, reminder hours, time
  zone): Claude reads them (FR-74-37) but cannot change them; reminders are sent by VMS, not Claude.
- The anonymous Growth metrics report (`/admin/growth-metrics`, V67 D-67-4): admin only.
- The "one active dream" rule of the source BRDs: VMS keeps many dreams (V66 D-66-1) and so does the connector.

### Project Deliverables

| # | Deliverable |
|---|---|
| 1 | V73 live in claude.ai; `plan_12_months` prompt (phase 0) |
| 2 | Method checks and support views: `check_item`, `support_match`, `priorities` (phase 1) |
| 3 | Search and bulk: wider `find_items`, catalogue and outside-plan preview and apply (phase 2) |
| 4 | New kinds: verse, issue report, plan share, Today preferences, vision area and progress note reads; `sharing` scope (phase 3) |
| 5 | Working with claude.ai: `calendar` view and .ics export, email-ready messages, account export, `changes_since` (phase 4) |
| 6 | MCP resources, resource templates, new prompts, completion, structured output (phase 5) |
| 7 | Consent page, Connected apps, help page coverage table, Khmer drafts (`docs/km-review-v74.csv`) (phase 6) |
| 8 | Flow test per phase; access sweep for each new kind and view; tool-count test kept at < 55 |
| 9 | `docs/API.md`, `USER_GUIDE.md`, `SECURITY.md`, `THREAT_MODEL.md` section 8, `docs/UAT_V74.md` |
| 10 | Wisdom, super-achiever and dream conversion coverage: kinds, actions, views, prompts, resources (phase 7) |

---

> **Build note (20 Dec 2026):** all phases are built, frontend and backend, on the proposed answers to Q-74-01 to
> Q-74-12. Still 54 tools (D-74-01). Decisions taken while building:
>
> - **D-74-07:** FR-74-02 was already met: V73 shipped the `plan_12_months` prompt. V74 keeps it and adds twelve more.
> - **D-74-08:** a backup path is switched to active through `update_step` (`active_path`), not a separate
>   `switch_path` action, so the step's path fields stay in one place. Path changes are not undoable (the app keeps no
>   earlier path).
> - **D-74-09:** in a preview, a row whose parent is a ref (`new:<ref>`) is checked when it is applied, so a refused
>   parent makes its children fail with a plain reason instead of being guessed. There is no "apply only the valid
>   rows" choice: the person fixes the plan and previews again.
> - **D-74-10:** the `describe_kinds` full list keeps only the first sentence of each kind's description (up to 50
>   characters) so all kinds still answer in under 8 KB (NFR-74-01). `describe_kinds` with one kind gives the whole text.
> - **D-74-11:** the criticism log refuses a "who said it" field outright (rather than dropping it), so Claude can tell
>   the person why; entries Claude adds read "Not shared with Claude" in that field.
> - **D-74-12:** resource templates (FR-74-23) are read live on every `resources/read`, through the same tools and
>   scopes, which answers Q-74-06 for now. Check in UAT whether claude.ai Projects keep a copy.

## 5. Assumptions & Constraints

### Assumptions

| ID | Assumption |
|---|---|
| A-01 | Every feature in scope already has an owner-scoped service used by the app; V74 adds no new business rule except the `sharing` scope check and the outside-plan mapping |
| A-02 | claude.ai supports MCP resources and resource templates and lets a person attach a resource to a chat or Project **Assumption** `[TBC]`. If not, FR-74-22 to 24 fall back to a `get_insight` view `method` returning the same text |
| A-03 | claude.ai supports `completion/complete` for prompt arguments **Assumption** `[TBC]`. If not, completion is skipped with no loss |
| A-04 | claude.ai reads `structuredContent` when a tool declares an `outputSchema`, and still shows the text part to older clients (MCP 2025-06-18) **Assumption** |
| A-05 | The person's calendar and email connectors in claude.ai, if any, accept an .ics link or a plain subject and body. VMS does not depend on any one of them |
| A-06 | The Dream Coach save gate R-01 to R-08 (V31) and the partner-type map in CLAUDE.md exist as server code that can be called without the AI **Assumption** `[TBC]`; if part of a rule lives only in the AI prompt, phase 1 moves it to the server first |
| A-08 | Every growth feature in section 6.7 has an owner-scoped service used by the app (`DailyLogService`, `GrowthLogService`, `GrowthAssessment`, `GrowthSummary`, `LearningModule`, `VisionStep` path); the source BRD rules (BR-01 to BR-10) are already enforced there |
| A-09 | The relationship log's conflict checklist fields and the partner "what they bring / what I offer" fields are already stored by V67 and V68 **Assumption** `[TBC]`; phase 7 checks the catalogue exposes them |
| A-07 | `connector_changes` plus the existing task history, activity and partner stage history give enough data for `changes_since` without a new audit table **Assumption** `[TBC]`; if not, phase 4 adds a light `plan_activity` table (next migration after V157) |

### Constraints

- **No new tool** (D-74-01). The tool list stays at 54; `ClaudeConnectorV73FlowTests` keeps its `< 55` check.
- Same transport, sign-in, limits, approval and undo as V72 to V73. Every write goes through the existing services.
- Spring Boot 3.5, Java 17, PostgreSQL, Flyway (next migration after V157), `-Werror`, BRD 33 controller rules.
- Backend line coverage ≥ 94%, branch ≥ 75%; Sonar new-code gate.

---

## 6. Functional Requirements

### 6.0 Phase 0: Finish V73

| ID | Requirement | Priority |
|---|---|---|
| FR-74-01 | V73 is deployed to the production backend and reaches claude.ai: after reconnecting, `tools/list` in claude.ai shows the V73 tools (`describe_kinds`, `list_records`, `get_record`, `add_record`, `update_record`, `run_action`, `set_today`, `get_insight`, `export_file`). The help page tells existing users to reconnect once. | Must |
| FR-74-02 | Build the `plan_12_months` prompt FR-73-18 asked for: argument `dream` (code), reads the dream's plan and date problems, asks for the start month and the review rhythm, proposes goals per quarter and steps per month, and saves only through `preview_plan_changes` then `apply_plan_changes` after the person agrees. | Must |
| FR-74-03 | Run `docs/UAT_V73.md` in claude.ai and fix what it finds before phase 1. | Must |

### 6.1 Phase 1: The method as checks Claude can call

| ID | Requirement | Priority |
|---|---|---|
| FR-74-04 | `get_insight` view **`check_item`** (`id` = a dream, goal, step or task code): runs the app's own checks and answers each one as pass, warn or fail with a plain reason. Dream: the Dream Coach save gate R-01 to R-08 (clear outcome, why, success, target date, area) and the CLAUDE.md coaching questions still open. Goal: has steps; completion rule. Step: complex without tasks; dates inside the goal. Task: owner, due date, priority, status; Blocked without a reason; late. | Must |
| FR-74-05 | `check_item` also accepts **unsaved** text (`draft` with kind and fields) so Claude can check a dream before proposing it. Nothing is saved. | Should |
| FR-74-06 | `get_insight` view **`support_match`** (`id` = an obstacle, blocked task or step code): the suggested support type from the obstacle type (the CLAUDE.md map: knowledge to mentor or expert, skill to trainer, time to delegate, money to sponsor, motivation to accountability partner, decision to advisor), then the person's existing helpers and partners that match, from `ObstacleSupport` helper and partner matches. | Must |
| FR-74-07 | `get_insight` view **`priorities`**: obstacle priority (`ObstacleSupport /priority`), message draft priority and follow-ups due (`CommunicationSupport`), in one answer, with the app's order. | Should |

### 6.2 Phase 2: Search and bulk

| ID | Requirement | Priority |
|---|---|---|
| FR-74-08 | `find_items` searches every kind the connection may read: vision areas, dreams, goals, steps, tasks, obstacles, helpers, partners, messages, reviews and all catalogue kinds (reflection kinds only with `reflections`). Its `kind` choice lists them all. Results show kind, code or id, title and parent. At most 25 results. | Must |
| FR-74-09 | `preview_plan_changes` and `apply_plan_changes` accept catalogue kinds marked bulk-safe in the catalogue (milestone, habit, follow-up, checklist item, synergy link, verse, inner blocker) beside the plan tree, so "add 12 monthly milestones" is one approval. Each row in the preview table names its kind. Reflection kinds and not-undoable actions are never bulk. | Should |
| FR-74-10 | **Bring in an outside plan:** `preview_plan_changes` takes `source: "outside"` with a nested list (vision area, dream, goal, step, task, plus optional obstacles and partners). Claude builds the list from what the person pasted or attached in chat (notes, a table, a spreadsheet Claude read itself). The preview marks each row new, matches existing (same title under the same parent) or refused (fails a rule), and the apply makes only new rows. One undo reverses the whole import for 7 days. VMS never receives the file. | Should |
| FR-74-11 | Limits for one apply: at most 200 rows; refused rows are listed with the rule they broke and nothing partial is saved unless the person agrees to "apply the valid rows". | Must |

### 6.3 Phase 3: New kinds

| ID | Requirement | Priority |
|---|---|---|
| FR-74-12 | Catalogue kind **`verse`** (guiding verses, `Verse`): list, read, add, edit, set "of the day", link to a vision area; archive and restore with `plan.archive`. | Should |
| FR-74-13 | Catalogue kind **`issue_report`**: the person's own reports only. List, read and add (a bug or an idea about VMS, with the page it concerns). The all-reports list and status changes stay admin-only. Claude asks before sending one. | Should |
| FR-74-14 | Catalogue kind **`plan_share`**: list the person's share links and revoke one with `plan.write`. **Creating** a link needs the new scope `sharing` (FR-74-27), because it shows the plan to people outside VMS. The link's token is shown once, as in the app. | Should |
| FR-74-15 | Catalogue kind **`today_preferences`**, read only, so Claude plans a day the way the person set Today up (for example how many items and which rhythm). Changing it stays in the app. | Could |
| FR-74-16 | `vision_area` and `progress_note` become readable through `list_records` and `get_record`; their writes stay on the V72.1 tools (D-73-02). | Should |

### 6.4 Phase 4: Working with the rest of claude.ai

| ID | Requirement | Priority |
|---|---|---|
| FR-74-17 | `get_insight` view **`calendar`** (`from`, `to`, optional `dream`): every dated item in the window (task start and due, step and goal targets, milestones, follow-ups, reviews due) with date, kind, code, title and a VMS link. Claude may offer to add them to the person's calendar through the person's own calendar connector. | Must |
| FR-74-18 | `export_file` `what: "calendar"`: the same items as an .ics file through the V73 one-time link (10 minutes, one use). Each event's UID is stable per item so a re-import updates instead of duplicating. | Should |
| FR-74-19 | `export_file` `what: "account"` with `format` `csv` (zip) or `pdf`: the full-account export of `AccountFiles`. Reflections are in it only when the connection has `reflections`; criticism entries and conflict notes never (BR-73-04). | Could |
| FR-74-20 | `draft_message` and `get_record` for a message also answer `email_ready`: subject, plain-text body, the partner's email if stored, and a `mailto:` link. Claude may offer to create a draft in the person's email connector, and calls `mark_message_sent` only after the person says it was sent. | Should |
| FR-74-21 | `get_insight` view **`changes_since`** (`since`, a date or "last_visit"): what changed in the person's plan since then, from the app and from Claude: added, done, late, newly blocked, archived, follow-ups that came due, coach comments received. "last_visit" means the connection's previous `tools/call` more than 6 hours ago. | Must |

### 6.5 Phase 5: MCP resources, prompts, completion and structured output

| ID | Requirement | Priority |
|---|---|---|
| FR-74-22 | Serve **MCP resources** (`resources/list`, `resources/read`): `vms://method` (the hierarchy and rules in original wording from `docs/METHOD.md`), `vms://coaching-questions` (dream, goal, step and blocked-task questions), `vms://review-questions` (daily, weekly, monthly), `vms://support-types` (obstacle type to support type), `vms://message-template` (the communication structure). No user data; read with `plan.read`. | Should |
| FR-74-23 | **Resource templates** for the person's own data: `vms://plan/{dream}` (the dream's plan as text), `vms://today`, `vms://week`. A person can attach one to a claude.ai Project so the plan travels with the conversation. Read at request time, never cached past the request. | Could |
| FR-74-24 | New **prompts**: `plan_12_months` (FR-74-02), `get_unstuck` (blocked task → check_item → obstacle type → support_match → draft message), `clarify_dream` (coaching questions and check_item until the dream passes), `break_down` (goal into 3 to 10 steps, or a complex step into tasks, with preview), `partner_outreach` (draft, email-ready, mark sent), `plan_my_week` (week plan plus calendar view), `bring_in_my_plan` (FR-74-10). Each prompt names the tools to read first and requires approval before saving. | Should |
| FR-74-25 | **Argument completion** (`completion/complete`) for prompt and resource arguments that take a code (dream, goal, step, task, partner): answers up to 20 matching codes with titles, owner-scoped. | Could |
| FR-74-26 | **Structured output:** `get_today`, `get_plan`, `list_dreams`, `find_items`, `list_records`, `get_record` and `get_insight` declare an `outputSchema` and answer `structuredContent` beside the current text. The text stays for clients that ignore structure. | Should |

### 6.6 Phase 6: Consent, help and visibility

| ID | Requirement | Priority |
|---|---|---|
| FR-74-27 | New scope **`sharing`**: an unticked box on the consent page under **Your plan**: "Create links that show my plan to people outside VMS". Needs `plan.write`. Connected apps shows it and a switch to stop it without disconnecting, as FR-73-27. | Should |
| FR-74-28 | The help page coverage table (FR-73-34) adds the new kinds, views, files, resources and prompts, and marks each still-out feature with its reason. Built from the catalogue. | Must |
| FR-74-29 | Help page prompts: "What's changed since last week?", "Check my research dream", "I'm stuck on T-045", "Put this week's tasks in my calendar", "Bring in this plan" (with a pasted list), "Email Dara about the venue". | Should |
| FR-74-30 | Connected apps shows the last 20 Claude actions in plain words (from `connector_changes` and reads of reflections or exports), so the person can see what Claude did without opening the change list. | Could |

### 6.7 Phase 7: The three growth systems

Coverage of every functional requirement in the three source BRDs. "Today" means after V73 (`6f43ce0`); "V74" names
the requirement that closes the gap. Account, privacy, export and reminder rows (wisdom FR-14 to 16, super-achiever
FR-14 to 16, dream conversion FR-15, 17, 18) are covered by BR-73-01, FR-74-19 and the out-of-scope list.

#### 6.7.1 Coverage: wisdom-based management (V67)

| Source FR | Feature | Connector today | V74 |
|---|---|---|---|
| FR-01 | Proverbs chapter of the day | none | FR-74-31 |
| FR-02, 03 | Verse of the day; verse library tagged by life area, searchable | none | FR-74-12, FR-74-32 |
| FR-04 | One action for today from the verse | only inside `daily_log`, behind `reflections` | FR-74-31 |
| FR-05 | Project vision with goals, steps and backup paths | plan tree yes; backup paths no | FR-74-47 |
| FR-06, 07 | Top three linked to goals; rate right thing, quality, finished | Today yes; ratings no | FR-74-33 |
| FR-08 | Character tracker | `character_entry` (reflections) | kept |
| FR-09 | Relationship log with the conflict checklist | `relationship_entry` (reflections) | FR-74-34 |
| FR-10 | Evening reflection | `daily_log` (reflections) | kept; FR-74-31 splits plan parts out |
| FR-11 | Weekly summary (streak, diligence %, character count, open conflicts, top verse) | `weekly_summary` read | FR-74-35 |
| FR-12 | Monthly review with verse patterns and vision prompt | `monthly_summary` read; vision and focus not saved | FR-74-35 |
| FR-13 | 12-week dashboard | `growth_dashboard` read | FR-74-36 |

#### 6.7.2 Coverage: super-achiever management (V68)

| Source FR | Feature | Connector today | V74 |
|---|---|---|---|
| FR-01 | 10-question profile assessment, retake every 90 days | `profile_assessment` read only | FR-74-38 |
| FR-02, 03 | 15 sessions in order, each with an action step | `learning_module` complete and complete_action_step | FR-74-39 |
| FR-04 | Dream → goals → steps → tasks | yes (V72.1) | kept |
| FR-05 | Weekly plan, tasks done % | `week_plan`; % in `weekly_summary` | FR-74-35 (check the number) |
| FR-06, 07 | Missing skills and resources per goal, each with a source; "source needed" | `goal_gap` behind `reflections`; no source link | FR-74-41 |
| FR-08 | Partner tracker: what they bring, what I offer, outreach date, stage history | partners yes; stage history read | FR-74-42 |
| FR-09 | Setback log (what happened, causes, lesson, next attempt) | `setback` (reflections) | FR-74-43 |
| FR-10 | Pitch template | `draft_message` with standard fields only | FR-74-44 |
| FR-11 | Weekly passion check, flag two low weeks | none | FR-74-45 |
| FR-12, 13 | Weekly review, 12-week dashboard | reads | FR-74-35, 36 |

#### 6.7.3 Coverage: dream conversion system (V69)

| Source FR | Feature | Connector today | V74 |
|---|---|---|---|
| FR-01 | Vision statement: looks like, why, target date | `add_dream` / `update_dream` | FR-74-46 |
| FR-02 | Goals and ordered steps | yes | kept |
| FR-03 | Backup path on any step, switchable to active | none | FR-74-47 |
| FR-04 | Six-chain check, 18 questions, retake every 30 days | `chain_assessment` (V65 short form) yes; `chain_full_check` read only | FR-74-48 |
| FR-05 | Chain-cutting plan: focus chain first, one action a week, counter-statement | `chain_plans` read only | FR-74-49 |
| FR-06 | Criticism log | out (BR-73-04) | FR-74-50 |
| FR-07, 08 | Skill and resource gaps linked to a partner with status | as super-achiever FR-06 | FR-74-41 |
| FR-09 | Daily priority: next dream step first, mark done | none | FR-74-51 |
| FR-10 | Request template | as pitch | FR-74-44 |
| FR-11 | Persistence log (attempt, result, lesson, next try) | `setback` (reflections) | FR-74-43 |
| FR-12 | Passion check | none | FR-74-45 |
| FR-13 | Weekly review with chain scores, engine activity, focus | `weekly_summary` read | FR-74-35 |
| FR-14 | Launch dashboard (launch pad to orbit) | `growth_dashboard` read | FR-74-52 |
| FR-16 | Weekly time check of hours on dream steps | not built in VMS (deferred in V69) | FR-74-53 |

#### 6.7.4 Requirements: wisdom-based management

| ID | Requirement | Priority |
|---|---|---|
| FR-74-31 | **Daily routine:** `get_insight` view `daily_routine` (optional `date`) answers the Proverbs chapter for the day in the person's time zone (BR-01, with the skipped-chapter offer at month end), the verse of the day, today's action, the top three, the five Daily Log steps done (read, capture, plan, execute, reflect) and the streak (BR-05). The **plan parts** (verse of the day, today's action, top three) can be saved with `plan.write` through a new kind `daily_plan_parts`; the **reflection parts** (evening reflection, lesson) stay on the `daily_log` reflection kind behind `reflections` (D-74-05). | Must |
| FR-74-32 | **Verse library:** the `verse` kind (FR-74-12) carries the life-area tag (Work, Money, Relationships, Character, Faith) and "of the day" (one per day, BR-02); `find_items` searches verse text and own words and filters by area, newest first. | Must |
| FR-74-33 | **Diligence ratings:** action `rate` on each top-three item: right thing (yes or no), quality (1 to 5), finished (yes or no), as the app's top-three score. The weekly diligence % (BR-04) is read from `weekly_summary` and matches the app. A fourth top task is refused with the app's 3-item message. | Must |
| FR-74-34 | **Relationship log:** the `relationship_entry` kind exposes the conflict checklist (listened first, answered gently, admitted my part, did good to the other person) and a `resolve` / `reopen` action; open entries appear in `weekly_summary` and `changes_since` (BR-08). The other person's name stays out of `changes_since` and search results. | Should |
| FR-74-35 | **Weekly and monthly growth review:** `weekly_summary` and `monthly_summary` keep their reads; a new kind `monthly_check` lets Claude save the month's **vision update** and **focus** (the app's monthly vision and focus) after the person agrees. The weekly review covers Monday to Sunday and the monthly review the calendar month; Claude may read them any day but says when the app would unlock them (BR-06, BR-07). | Must |
| FR-74-36 | **Growth dashboard:** `growth_dashboard` answers structured output (FR-74-26) with 12 weeks of streak, diligence %, tasks done %, passion and chain scores, so Claude can describe trends. | Should |
| FR-74-37 | **Growth settings, read only:** `get_insight` view `growth_settings`: hide wisdom, reminder hours, time zone, wisdom life areas offered. When **hide wisdom** is on, `daily_routine` and the prompts leave out verses and Proverbs, and Claude does not offer them. | Must |

#### 6.7.5 Requirements: super-achiever management

| ID | Requirement | Priority |
|---|---|---|
| FR-74-38 | **Achiever profile:** kind `profile_assessment` gains `add` (the 10 answers) and answers the profile (drifter, pursuer, achiever) with the app's one-line explanation. A retake inside 90 days is refused with the unlock date from the server. | Must |
| FR-74-39 | **Mentoring session path:** the `learning_module` kind refuses a session whose previous action step is not done, naming the pending step (BR-01); `next_module` answers the next session with its content and exercise questions so Claude can run the session in chat and save the rows and the action step with its note. | Must |
| FR-74-40 | **Weekly plan and completion:** `weekly_summary` answers tasks done ÷ tasks planned for the week (BR-04 of super-achiever) with the same number as the app; a test checks it. | Must |
| FR-74-41 | **Know-how and resource gaps:** `goal_gap` moves from `reflections` to `plan.read` / `plan.write` (D-74-04). Fields: goal, type (skill, money, time, equipment, contacts, knowledge, other), what is missing, source (a helper or partner code, or free text). A gap with no source is flagged **source needed** in `check_item`, `weekly_summary` and `changes_since` (BR-05, dream conversion BR-08). Actions: `close`, `reopen`, `set_source`, `make_step` (the app's gap-to-step action). | Must |
| FR-74-42 | **Partner tracker:** `update_partner` accepts what they bring, what I offer in return and outreach date; stage changes follow the app's stages (D-66-5) and appear in `partner_stage_history` and in that week's `weekly_summary`. | Should |
| FR-74-43 | **Setback and persistence log:** the `setback` kind stays behind `reflections` and exposes the persistence fields (attempt, result, lesson, next try). An entry without lesson and next attempt is saved as incomplete and listed as open (BR-07). | Should |
| FR-74-44 | **Pitch and request templates:** `draft_message` gains `template`: `standard` (today), `pitch` (who, what I want, their gain, their risk of loss, my proof, my ask) or `request` (who, what I ask, their benefit, my proof, the next step). Each maps onto the stored message fields so the message shows in the app as usual. | Should |
| FR-74-45 | **Passion check:** new kind `passion_check` (per week and dream): energy 1 to 5 and why the dream matters, under `plan.read` / `plan.write` (Q-74-10). Two checks in a row at 2 or lower answer a **revisit your why** flag (BR-08) in `weekly_summary`, `changes_since` and the weekly prompt, and Claude offers to reread the dream's why with the person. | Must |

#### 6.7.6 Requirements: dream conversion system

| ID | Requirement | Priority |
|---|---|---|
| FR-74-46 | **Vision statement:** `add_dream` and `update_dream` accept what it looks like, why it matters and target date; `check_item` fails a dream with no why (dream conversion AC FR-01) as the app does. | Must |
| FR-74-47 | **Backup paths:** `update_step` accepts a backup path (one or more, as the app's step path), and action `switch_path` on a step makes a backup path active. `get_plan` shows backup paths under their step. | Must |
| FR-74-48 | **Six-chain full check:** kind `chain_full_check` gains `add` (18 answers, 3 per chain). The server computes each chain score (average, 1 to 10, BR-03), the focus chain (highest, ties to the lower number, BR-04) and progress (first minus latest, BR-05), and refuses a retake inside 30 days with the unlock date. | Must |
| FR-74-49 | **Chain-cutting plans:** new kind `chain_plan` (one per chain): read the prompts, this week's action and the counter-statement; `update_record` saves the person's answers and counter-statement; actions `week_action_done` and `undo_week_action` (undo restores the earlier state, V69). The focus chain is listed first. | Must |
| FR-74-50 | **Criticism log:** `criticism_entry` becomes reachable with `reflections` **and** a new unticked consent line "Include my criticism log" (Q-74-09). The "by whom" field and any name in it are never sent; Claude sees what was said, what is useful and what I will change, and can run `change_made`. Obstacle conflict notes stay out (BR-73-04 kept for them). | Should |
| FR-74-51 | **Next dream step first:** `get_today` and `daily_routine` list the next open dream step first (the app's next-dream-step pick); action `done` on it marks it done and `undo` restores the step's previous status unless it was changed elsewhere (V69, V154). | Must |
| FR-74-52 | **Launch dashboard:** `growth_dashboard` answers the launch stage per dream: launch pad 0–24%, lift-off 25–49%, climb 50–74%, near orbit 75–99%, orbit 100% (goals done ÷ all goals, BR-07). | Should |
| FR-74-53 | **Time check:** if VMS stores hours on tasks (`actualHours`), `get_insight` view `time_check` answers the week's hours on dream steps per dream. The weekly time check screen itself is not built (deferred in V69), so nothing is saved. | Could |

#### 6.7.7 Requirements: shared by the three systems

| ID | Requirement | Priority |
|---|---|---|
| FR-74-54 | **Prompts:** `wisdom_morning` (chapter, verse, action, top three), `wisdom_evening` (reflection, needs `reflections`), `mentoring_session` (run the next session and its action step), `chain_cutting_week` (focus chain, this week's action, counter-statement), `growth_weekly_review` (one review with every weekly figure of the three systems: streak, diligence %, character count, open conflicts, top verse, tasks done %, sessions done, partner changes, open setbacks, passion, steps done %, chain scores, engine activity, focus for next week) and `growth_monthly_review` (verse patterns, vision update, focus). Each skips wisdom parts when hide wisdom is on. | Must |
| FR-74-55 | **Resources:** `vms://growth/six-chains` (the six chains and their questions), `vms://growth/profiles` (drifter, pursuer, achiever), `vms://growth/diligence` (the diligence questions), `vms://growth/session-path` (the 15 session titles and their action steps), `vms://growth/launch-stages`. Original wording, as in the app. | Should |
| FR-74-56 | **Not therapy:** any answer that includes chain scores, a chain plan or the criticism log carries the app's "this is not therapy" note, and the help lines (`ai_settings.help_lines`) when any chain is 9 or more (V69). The prompts tell Claude to show them and not to diagnose. | Must |
| FR-74-57 | **Coverage table:** the help page coverage table (FR-74-28) gains three sections, one per growth system, listing each source FR as change, read or out with its reason, built from catalogue tags. | Must |
| FR-74-58 | **Same numbers as the app:** every growth figure the connector answers (streak, diligence %, tasks done %, steps done %, chain scores and progress, passion flag, launch stage) comes from the same service method the app's screen uses; one consistency test per figure. | Must |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-74-01 | Tool clarity | Still 54 tools. Each widened tool's description names its new choices in one line. `describe_kinds` without a kind stays under 8 KB. |
| NFR-74-02 | Security | Every new kind, view, resource template, completion and export goes through owner-scoped services; the access sweep gains a case for each (user A cannot see, find, complete, export or revoke user B's data). |
| NFR-74-03 | Privacy | `find_items`, `changes_since`, `calendar` and completion never return reflection titles or text without `reflections`. Criticism and conflict text never leave VMS. Resources hold no personal data except the templates of FR-74-23. |
| NFR-74-04 | Performance | Reads within 800 ms (p95); `check_item` within 500 ms; preview of 200 rows within 3 s; calendar .ics within 3 s for 1,000 items. |
| NFR-74-05 | Limits | Existing 60 calls a minute and 2,000 a day. 5 outside-plan applies an hour. 5 issue reports a day per person. 10 exports an hour (shared with V73). |
| NFR-74-06 | Consistency | `check_item`, `support_match` and `priorities` call the same server code the app uses; a test checks the connector and the app give the same answer for the same record. |
| NFR-74-07 | Compatibility | A client that does not support resources, completion or structured output keeps working exactly as with V73. |
| NFR-74-08 | Testing | Coverage ≥ 94% lines and ≥ 75% branches; Sonar gate; `ControllerRulesTest`, `AccessControlSweepTests`, `EffectiveJavaRulesTest` and the V72 to V73 flow tests pass; one flow test per phase. |
| NFR-74-09 | Language | Consent box, Connected apps, help page, coverage table and prompt titles in Khmer, rows in `docs/km-review-v74.csv`. |
| NFR-74-10 | Safety | Growth answers never diagnose; the not-therapy note and help lines follow FR-74-56. Criticism "by whom" and relationship names never leave VMS through search or `changes_since`. |
| NFR-74-11 | Growth access | The access sweep covers every growth kind and action (daily plan parts, verse, monthly check, profile assessment, chain full check, chain plan, passion check, goal gap, criticism entry). |

### Business rules

| ID | Rule |
|---|---|
| BR-74-01 | The connector grows by kinds, views, files, resources and prompts, not tools (D-74-01). A BRD that needs a new tool must remove or merge one. |
| BR-74-02 | Claude's coaching checks are the app's checks. If they disagree, the app's rule is right and the connector is the bug. |
| BR-74-03 | Anything that shows the plan outside VMS (share links) needs the `sharing` scope and the person's approval in the chat. |
| BR-74-04 | VMS gives other connectors content (an .ics link, an email-ready message), never acts in them. A message is marked sent only after the person says so. |
| BR-74-05 | An outside plan is previewed in full and applied in one approval; it never overwrites an existing record. |
| BR-74-06 | All V72 to V73 business rules stay (BR-73-01 to 06). |
| BR-74-07 | The growth systems' rules are the app's: session order, 90-day and 30-day retake locks, 3 top tasks, streak only when all Daily Log steps are done, score and progress formulas, two low passion weeks, source needed. The connector never computes them itself. |
| BR-74-08 | Plan data stays under the plan permissions; feelings stay under `reflections`. A growth record moves between them only by a BRD decision (D-74-04, D-74-05). |

### Decisions

| ID | Decision |
|---|---|
| D-74-01 | No new tools in V74. New reach goes into the catalogue, `get_insight`, `export_file`, `find_items`, the preview and apply pair, and MCP resources, prompts and completion. Reason: the list is at 54 of 55 and V73 showed kind-based tools work. |
| D-74-02 | The Excel file upload stays in the app. An outside plan comes in as rows Claude has already read, through preview and apply, so the person sees every row before it is saved and one undo reverses it. |
| D-74-03 | The app's AI features stay out; their question lists and rules are served as resources and checks so Claude gives the same coaching without spending the app's AI budget. |
| D-74-04 | Goal gaps (know-how and resource gaps) and passion checks are plan data in the super-achiever and dream conversion systems, so they move to `plan.read` / `plan.write`. Setbacks, character, relationship, fear, gratitude, attitude and the evening reflection stay behind `reflections`. |
| D-74-05 | The Daily Log is split: verse of the day, today's action and the top three are plan parts (`plan.write`); the evening reflection and lesson stay a reflection. |
| D-74-06 | Growth features land as kinds, actions, views, prompts and resources, so phase 7 adds no tool (D-74-01). |

### Open questions

| ID | Question | Proposed answer |
|---|---|---|
| Q-74-01 | Is "no new tools" too strict? | Keep it for V74. If a later BRD truly needs one, merge `list_late` and `list_date_problems` into `get_insight` views first. |
| Q-74-02 | Should Claude create plan share links at all? | Yes, behind the unticked `sharing` scope and an approval in the chat; listing and revoking need only `plan.write`, because revoking makes the plan more private. |
| Q-74-03 | Should the full-account export include reflections? | Only with `reflections`; never criticism or conflict notes. |
| Q-74-04 | What does "last_visit" mean for `changes_since`? | The connection's previous call more than 6 hours ago; the person can always give a date instead. |
| Q-74-05 | Should coaches get their own connector scope now (Q-73-06)? | Not in V74. Write a separate BRD with a `coach.read` scope, cohort checks on every call and journal sharing rules (CLAUDE.md rule 14). |
| Q-74-06 | Should resource templates (the person's plan as a resource) be built if claude.ai Projects copy them? | Only if claude.ai reads them live; if a Project keeps a copy, drop FR-74-23 to avoid stale plans. Check during phase 5. |
| Q-74-07 | Should issue reports from Claude be marked as coming from Claude? | Yes, a "sent from Claude" tag, so the admin can tell them apart. |
| Q-74-08 | Should goal gaps move from `reflections` to the plan permissions (D-74-04)? | Yes. They name a missing skill or resource and its source, which the weekly review must flag; they are not feelings. Existing connections see them with `plan.read` at once. |
| Q-74-09 | Should Claude reach the criticism log at all? | Yes, but only with `reflections` plus a separate unticked line "Include my criticism log", and never the "by whom" field. The source BRD makes it part of cutting the criticism chain. |
| Q-74-10 | Passion checks: plan or reflection? | Plan. An energy score and the dream's why are part of the plan's review; nothing names another person. |
| Q-74-11 | Split the Daily Log (D-74-05)? | Yes. Without it, the wisdom morning routine needs the `reflections` permission just to save a verse and an action. |
| Q-74-12 | Follow the source BRDs' "one active dream" rule in the connector? | No. VMS keeps many dreams (D-66-1); prompts ask which dream when it matters. |

---

## 8. User Acceptance Criteria

| ID | Scenario | Expected |
|---|---|---|
| AC-74-01 | Reconnect the connector in claude.ai and ask "What can you do in VMS?" | Claude names the V73 and V74 abilities; `describe_kinds` works |
| AC-74-02 | Use the "Plan 12 months" prompt on the research dream | Claude asks the start month and rhythm, shows a preview table, and saves only after approval; one undo reverses it |
| AC-74-03 | "Check my dream *Be healthier*" | Claude reports the same failing rules the app's Dream Coach shows and asks the open coaching questions |
| AC-74-04 | "I'm stuck on T-045, I don't have the money" | Claude suggests a financial partner or sponsor, lists matching helpers and partners from VMS, and offers to draft a message |
| AC-74-05 | "Find my partner Dara" and "Find the reading habit" | Each answers the right record and code |
| AC-74-06 | "Add a milestone at the end of each month next year" | One preview of 12 milestones; one approval; all 12 in VMS |
| AC-74-07 | Paste a 30-line plan and say "Bring this into VMS under Career" | Preview marks new, matching and refused rows; after approval only new rows exist; undo removes them all |
| AC-74-08 | "Put this week's tasks in my calendar" (with a calendar connector) | Claude reads the `calendar` view and adds the events through the calendar connector; or, without one, gives the .ics link |
| AC-74-09 | "Email Dara about the venue" (with an email connector) | Claude drafts in VMS, creates an email draft, and marks the message sent only after the person confirms |
| AC-74-10 | "What's changed since last week?" | Claude lists items added, done, late and newly blocked, including changes made in the app |
| AC-74-11 | "Create a share link for my plan" without `sharing` | Refused: connect again and tick the sharing box |
| AC-74-12 | With `sharing`: create, then "revoke it" | The link is made after approval and revoked; the app's share list matches |
| AC-74-13 | "Report a bug: the timeline doesn't scroll on my phone" | Claude asks first, then the report is in VMS tagged as sent from Claude |
| AC-74-14 | "Add my verse Proverbs 16:3 to Career and make it today's verse" | The verse is in VMS, linked and marked of the day |
| AC-74-15 | Without `reflections`: `find_items` for a word in a fear entry | No reflection appears |
| AC-74-16 | User A asks to find, check, export, complete or revoke user B's items | Not found; nothing changes |
| AC-74-17 | `tools/list` with every scope | 54 tools |
| AC-74-18 | CI on the V74 commit | Backend verify, frontend tests and build, Sonar gate all pass |
| AC-74-19 | Use "Wisdom morning" on 16 December | Claude shows Proverbs 16, saves the verse of the day, today's action and the top three without the `reflections` permission |
| AC-74-20 | "Rate my top three: first done and right, quality 4; second not finished" | Ratings saved; the weekly diligence % in Claude equals the app's |
| AC-74-21 | Hide wisdom is on; use "Plan my day" | No verse or Proverbs is offered |
| AC-74-22 | "Update this month's vision and set the focus to finishing the concept note" | The month's vision and focus show in the app's monthly review |
| AC-74-23 | Take the achiever profile in chat, then try again the next day | Profile saved with its explanation; the retake is refused with the unlock date |
| AC-74-24 | "Run my next mentoring session" while the previous action step is open | Claude names the pending action step; after it is marked done, the next session runs and its rows are saved |
| AC-74-25 | "I need a statistician for goal G-004" with no source | The gap is saved under `plan.write` and flagged source needed; after "Dara can help", the flag clears |
| AC-74-26 | "Draft a pitch to P-003 for a sponsorship" | A message with the pitch parts is drafted and shows in the app |
| AC-74-27 | Two passion checks of 2 in a row | `weekly_summary` and Claude raise "revisit your why" |
| AC-74-28 | "Add a backup path to S-012: hire a freelancer", then "switch to it" | The backup path shows under the step and becomes active |
| AC-74-29 | Take the 18-question chain check in chat; fear scores 9 | Scores, focus chain and progress match the app; the not-therapy note and help lines are shown |
| AC-74-30 | "Mark this week's fear action done", then "undo that" | Done, then restored, in the app's chain plan |
| AC-74-31 | With `reflections` but without "Include my criticism log": "Show my criticism log" | Refused, naming the consent line |
| AC-74-32 | With both: "Show my criticism log" | Entries shown without "by whom" |
| AC-74-33 | "Do my growth weekly review" | Claude reads one summary with every weekly figure of the three systems and the numbers match the app |
| AC-74-34 | User A asks for user B's passion checks, chain plan, gaps or profile | Not found; nothing changes |

---

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Content | Requirements | Estimate |
|---|---|---|---|
| 0 | V73 live in claude.ai, UAT V73, `plan_12_months` | FR-74-01 to 03 | 1 day + UAT |
| 1 | `check_item`, `support_match`, `priorities` | FR-74-04 to 07 | 1.5 days |
| 2 | Wider `find_items`, catalogue bulk, outside plan | FR-74-08 to 11 | 2 days |
| 3 | Verse, issue report, plan share, Today preferences, vision area and progress note reads | FR-74-12 to 16 | 1.5 days |
| 4 | Calendar view and .ics, account export, email-ready, `changes_since` | FR-74-17 to 21 | 2 days |
| 5 | Resources, templates, prompts, completion, structured output | FR-74-22 to 26 | 2 days |
| 6 | `sharing` scope, consent page, Connected apps, help page, Khmer, docs | FR-74-27 to 30 | 1 day |
| 7 | Wisdom, super-achiever and dream conversion coverage; scope moves D-74-04, D-74-05; growth prompts and resources | FR-74-31 to 58 | 3 days |
| UAT | Run `docs/UAT_V74.md` in claude.ai | AC-74-01 to 34 | `[TBC]` |

Each phase ships on its own. After phase 1, Claude coaches with the app's rules. After phase 4, Claude can work VMS
together with the person's calendar and email. After phase 7, a person can follow the wisdom routine, the session path
and the chain plans entirely in claude.ai.

---

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-74-01 | Widened tools become harder for Claude to use than separate ones | Medium | Medium | One-line choice lists in descriptions; prompts that name the view; flow tests with realistic requests |
| R-74-02 | An outside plan creates many wrong records | Medium | Medium | Full preview, matching against existing titles, 200-row cap, one undo for the whole import |
| R-74-03 | A share link made by mistake shows the plan to strangers | Low | High | Separate unticked scope, approval in the chat, revoke from Claude or the app, listed in the security log |
| R-74-04 | `changes_since` or search leaks reflection titles | Low | High | Scope check in each view; access sweep and privacy tests (NFR-74-03) |
| R-74-05 | Connector checks drift from the app's checks | Medium | Medium | Same server code; consistency test (NFR-74-06) |
| R-74-06 | claude.ai does not support resources or completion | Medium | Low | Fallbacks in A-02 and A-03; nothing else depends on them |
| R-74-07 | Calendar events duplicate on re-export | Medium | Low | Stable UID per item (FR-74-18) |
| R-74-08 | Chain, criticism or setback talk is taken as therapy | Low | High | Not-therapy note and help lines on every such answer (FR-74-56); prompts forbid diagnosis |
| R-74-09 | Moving goal gaps to plan permissions surprises existing users | Low | Medium | Connected apps and the help page say so; the consent page lists gaps under Your plan |

---

## 11. Project Team

### Project Team Structure

| Role | Name | Responsibility |
|---|---|---|
| Product Owner | `[TBC]` | Answers Q-74-01 to 12; runs UAT |
| Developer | Claude Code | Builds phases 0 to 7, tests and documents |
| Content reviewer | `[TBC]` | Checks growth prompts and resources use original wording and the not-therapy note |
| Security reviewer | `[TBC]` | Reviews the `sharing` scope, outside-plan import, account export and the threat model update |
| Khmer reviewer | `[TBC]` | Reviews `docs/km-review-v74.csv` |

### Stakeholders

| Stakeholder | Interest |
|---|---|
| VMS users who plan in Claude | Coaching that matches the app; calendar, email and outside plans in one conversation |
| Users with plans elsewhere | Bring them into VMS without retyping |
| Admins | Issue reports from Claude, tagged; share links in the security log |
| Coaches | No change in V74 (Q-74-05) |

---

## 12. Project Sign Off Sheet

### Signatories

| Role | Name | Signature | Date |
|---|---|---|---|
| Product Owner | `[TBC]` | | |
| Security reviewer | `[TBC]` | | |

### Deliverables Accepted

`[TBC]`: deliverables 1 to 10, to be ticked after UAT.

### User Acceptance Criteria Met

`[TBC]`: AC-74-01 to 34, to be ticked after UAT.
