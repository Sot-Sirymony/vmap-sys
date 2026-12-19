# Business Requirements Document

> **Document note:** BRD **V72.1.0** for the Vision Mapping Management System (VMS). It extends
> [BRD V72.0.0](BRD_VisionMappingManagementSystem_v72.0.0.md) (the Claude connector), which extends the consolidated
> baseline [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md) and
> [BRD V71.0.0](BRD_VisionMappingManagementSystem_v71.0.0.md). Everything in those documents stays in force unless a
> requirement below changes it.
>
> **Source:** the product owner's request of 19 Dec 2026: "write BRD V72.1 to support claude.ai can adjust everything
> on VMS". It came up while building a 12-month career timeline for dreams D-001 to D-007 in claude.ai. Claude could
> add goals and steps, but could not set a dream's target date or priority. Checked against the code on `main`
> (commit `bd2e831`).
>
> **Update 19 Dec 2026:** Claude in claude.ai then asked to "extend the connection". It wants `update_dream`,
> `update_goal` and `update_step`, each able to set a **start date** and a **target date**, and a **start date** on
> `update_task`, so it can apply every date of the person's roadmap sheet. VMS has no start date on dreams, goals or
> steps today, so this update adds one (FR-72.1-34 to 37, Q-72.1-07). Statements not found in the code are marked **Assumption**; missing facts are marked `[TBC]`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v72.1.0 · **Status:** Built in full (phases 1a to 4), 19 Dec 2026; awaiting UAT, the Khmer review and sign-off ·
> **Date:** 19 Dec 2026

---

## 1. Executive Summary

V72.0.0 lets Claude read a person's plan and make a small set of changes: add goals, steps, tasks and obstacles,
update a task or a step's status, and put a task on Today. Everything else has to be changed in the VMS app. Planning
in a conversation therefore stops halfway. Claude can propose a 12-month timeline, but the person has to type every
dream's date and priority by hand.

V72.1.0 lets Claude **adjust everything a person can adjust in their own plan**, under the same rules as the app:

- **Edit any field** of a vision area, dream, goal, step or task: title, description, priority, target and due dates,
  status, owner, order and parent.
- **Plan many items in one go.** Claude shows a timeline as a preview. The person approves it once, and every date,
  priority and order in it is saved together, or none is.
- **Keep the supporting records up to date:** obstacles, helpers, partners, messages, reviews and progress notes.
- **Archive and restore,** never delete permanently. Archiving needs its own tick on the consent page.
- **Undo.** Any change made through Claude can be undone for 7 days, from Claude or from Account → Connected apps.

Unchanged from V72.0.0:
- Account and security settings, admin work, coach work and private journals stay out of the connector.
- Claude still asks the person before every change.

---

## 2. Project Background

### Current state (checked in the code, 19 Dec 2026)

| Area | Today |
|---|---|
| Read tools | `get_today`, `list_dreams`, `get_plan`, `find_items`, `list_blocked`, `list_late`, `get_item`, `list_helpers_and_partners` |
| Write tools (`plan.write`) | `add_goal`, `add_step` (up to 20), `add_task`, `update_task` (status, progress, due date, next action, blocker), `update_step_status`, `add_obstacle`, `add_to_today` |
| Not reachable from Claude | Any change to a vision area or dream; goal edits after creation; step fields other than status; task title, owner, priority and start date; reordering; moving an item to another parent; obstacle, helper, partner, message and review edits; archive and restore |
| Change trail | `connector_changes` stores the tool, record kind, ID, code and action. It does not store before and after values, so a change cannot be undone |
| App endpoints that already exist | Dreams and goals each have update (`PUT`), status (`PATCH /status`), reorder (`PATCH /reorder`), archive, restore and progress override; dreams also have "current" (`PUT /{id}/current`). The connector can reuse the services behind them |
| Dream fields | title, description, whyImportant, successDefinition, dreamType, priority, letterRank, targetDate, status, moonshot, scheduleMode, commitment fields, sortOrder, current, archived |
| Goal fields | title, description, successCriteria, priority, letterRank, targetDate, status, progress override, moonshot, scheduleMode, sortOrder, archived |
| Start dates | Only tasks have one (`TaskItem.startDate`, beside `dueDate`). Steps have a target date and a planned week; goals have a target date; dreams have a target date and a commitment start date, which belongs to the signed pledge. No dream, goal or step has a start date |

### Problems addressed

| # | Problem |
|---|---|
| P-01 | Claude can propose a timeline but cannot save it; dream dates and priorities must be typed in the app |
| P-02 | A goal or step added by Claude with a wrong date or title cannot be corrected from Claude |
| P-03 | Saving a 12-month plan through single-item tools would take dozens of approvals, one per item |
| P-04 | Changes made through Claude cannot be undone; the person must remember the old values |
| P-05 | Finished or abandoned items cannot be archived from Claude, so plans fill up with stale items |
| P-06 | A roadmap has a start and an end for each dream, goal and step, but VMS stores only the end, so Claude has nowhere to put the start |

---

## 3. Business Objectives

### Short-term Goals

1. A person can build and save a full 12-month timeline (dreams, goals, steps, dates, priorities, order) in one
   claude.ai conversation, with no typing in the VMS app.
2. Every field a person can edit in the app on their own plan can also be edited from Claude (FR-72.1-01 to 12).
3. Each change made through Claude can be undone for 7 days.

### Long-term Goals

1. Claude becomes a planning partner for weekly and monthly reviews: it reads the plan, proposes changes, and saves
   the ones the person approves.
2. The connector covers the same plan actions as the app, so new app features get a matching tool in their own BRD.

---

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Edit tools for vision areas, dreams, goals, steps and tasks (every field the person can edit in the app).
- Add tools for vision areas and dreams (goals, steps and tasks already exist).
- Reorder and move tools (change order; move a task to another step, a step to another goal, a goal to another
  dream, a dream to another vision area).
- Batch planning: a preview tool and an apply tool for timelines (dates, priorities, order, status) across many items.
- Date tools: shift a branch by N days; list date problems (a child due after its parent).
- Supporting records: edit or resolve obstacles; add, edit and link helpers and partners; draft, edit and mark
  messages sent; add and edit reviews; add progress notes.
- Archive and restore for every record above (soft only), behind a new scope.
- Undo for 7 days, with before and after values stored per change.
- Updates to the consent page, Connected apps, help page, docs and Khmer text.

**Out of scope**

- Permanent delete of anything (CLAUDE.md rule 12; BR-72-03 stays for permanent delete).
- Account, password, two-step sign-in, sessions, appearance, reminders and AI consent settings.
- Admin, user management, roles, security access, cohorts and coach actions.
- Fear and attitude journals, Daily Log reflections, gratitude, Criticism, Character, Relationship and Setbacks logs
  (BR-72-04 stays; see Q-72.1-05).
- Excel import and export, PDF and report generation, share links.
- The app's own AI features (Get help assistant, Streamline AI, Dream Coach).

### Project Deliverables

| # | Deliverable |
|---|---|
| 1 | Edit, add, reorder and move tools for the plan tree (phase 1) |
| 2 | Timeline preview and apply tools, date shift and date problems (phase 2) |
| 3 | Supporting-record tools (phase 3) |
| 4 | `plan.archive` scope, archive and restore tools, undo tool and 7-day undo store (phase 4) |
| 5 | Consent page, Connected apps (with Undo) and help page updates, with Khmer drafts |
| 6 | Flow tests, access sweep per tool and rule tests; coverage gate kept |
| 7 | `docs/API.md`, `USER_GUIDE.md`, `SECURITY.md`, `THREAT_MODEL.md` section 8 and `docs/UAT_V72_1.md` |

---

## 5. Assumptions & Constraints

### Assumptions

| ID | Assumption |
|---|---|
| A-01 | Every edit the connector offers already exists in a VMS service used by the app, so no new business rule is needed. Where a tool needs a rule the app does not have (for example the batch apply), it is stated below |
| A-02 | A person who ticked "Add and change items in my plan" in V72.0.0 agreed to edits of any kind, so the new edit tools come under `plan.write` without asking again (Q-72.1-01) |
| A-03 | Claude can keep a preview from one tool call and pass its ID to the next call (normal MCP tool use) |
| A-04 | A batch of up to 100 changes fits in one database transaction within 2 seconds on the current Render instance `[TBC]` |

### Constraints

- Same transport, sign-in and limits as V72.0.0 (OAuth 2.1, `/mcp`, 60 calls a minute, 2,000 a day).
- Every write runs through the existing service methods, so ownership checks and business rules cannot be skipped.
- No new call from VMS to Claude; the app's AI budget is not used.
- Spring Boot 3.5, Java 17, PostgreSQL, Flyway (next migration after V155), `-Werror`, BRD 33 controller rules for
  any new `/api/v1` endpoint.

---

## 6. Functional Requirements

### 6.1 Phase 1: Edit the plan tree

| ID | Requirement | Priority |
|---|---|---|
| FR-72.1-01 | `update_vision_area`: name, description, priority, status (Active, Paused, Completed). Only the fields sent change. | Must |
| FR-72.1-02 | `add_vision_area` and `add_dream`. `add_dream` needs a vision area, title, why important, success definition, priority and target date, as the app does. A vague dream gets the app's clarity questions back, so Claude can ask them. | Must |
| FR-72.1-03 | `update_dream`: title, description, why important, success definition, dream type, priority, letter rank, start date (FR-72.1-34), target date, status (Idea, Active, Paused, Completed), moonshot and moonshot vision, schedule mode, and "current dream". Only the fields sent change. | Must |
| FR-72.1-04 | `update_goal`: title, description, success criteria, priority, letter rank, start date (FR-72.1-34), target date, status, schedule mode. Completed follows CLAUDE.md rule 8: refused while steps or tasks are open, unless `confirm_override` is true and the person agreed to it in the chat. | Must |
| FR-72.1-05 | `update_step`: title, description, sequence number, complex flag, priority, start date (FR-72.1-34), target date, status. Marking a step complex with no tasks returns the app's "break it into tasks" prompt (CLAUDE.md rule 7). | Must |
| FR-72.1-06 | `update_task` gains title, description, owner, priority, start date, estimated and actual hours. Existing fields and the Blocked rule stay. | Must |
| FR-72.1-07 | `set_progress`: set or clear a custom progress percentage on a dream, goal or step (V38.13). Custom values stay clearly marked as custom in the app. | Should |
| FR-72.1-08 | `reorder`: set the order of dreams in a vision area, goals in a dream, or steps in a goal, by passing the full ordered list of codes. | Must |
| FR-72.1-09 | `move_item`: move a task to another step, a step to another goal, a goal to another dream, or a dream to another vision area. Both parents' progress is recalculated. | Should |
| FR-72.1-10 | Every edit tool takes either the item's code (`D-003`) or its ID. A title that matches more than one item is refused with the matching codes, so Claude asks which one. | Must |
| FR-72.1-11 | Each edit returns the item's new values and lists which fields changed, with the VMS link. | Must |
| FR-72.1-12 | Statuses, priorities and dream types use the app's values. A wrong value is refused with the list of allowed values. | Must |

#### Start dates on dreams, goals and steps (update of 19 Dec 2026)

| ID | Requirement | Priority |
|---|---|---|
| FR-72.1-34 | Dreams, goals and steps get an optional **start date** (migration after V155: `start_date DATE NULL` on `dreams`, `goals` and `vision_steps`). Existing rows stay empty. It is separate from the dream's commitment start date, which stays part of the pledge (Q-72.1-06). | Must |
| FR-72.1-35 | The start date is shown and editable in the app: the dream, goal and step forms, record details, and the REST requests and responses (`DreamRequest`, `GoalRequest`, `StepRequest` and their responses). It is optional everywhere. | Must |
| FR-72.1-36 | A start date after the same item's target date is refused with "The start date must be on or before the target date." A child that starts before its parent starts, or ends after its parent ends, is a warning, not a refusal (BR-72.1-05). | Must |
| FR-72.1-37 | The Timeline (V49) draws a dream, goal or step bar from its start date when it has one, and otherwise as it does today. `list_date_problems` (FR-72.1-17) reports a start after the target, and items with a target date but no start date. Excel export adds a Start Date column to the Dreams, Goals and Steps sheets; import reads it when present. | Should |

`update_task` (FR-72.1-06) already covers the task's start date, which exists today.

**Ships first.** Claude asked for FR-72.1-03 to 06 and FR-72.1-34 to 36 to save a roadmap. They form phase 1a and can be
released before the rest of phase 1.

### 6.2 Phase 2: Plan many items at once (timeline)

| ID | Requirement | Priority |
|---|---|---|
| FR-72.1-13 | `preview_plan_changes`: takes a list of up to 100 changes. Each change is an item code plus any of target or due date, start date (on every level, FR-72.1-34), priority, status, order and title. Nothing is saved. It returns a preview ID (valid 30 minutes) and a table of each item's old value → new value, plus every rule a change would break (for example "G-004 target date is after its dream's target date"). | Must |
| FR-72.1-14 | `apply_plan_changes`: takes a preview ID and saves the whole preview in one transaction. If any change now breaks a rule, or an item changed since the preview, nothing is saved and the problems are listed. Refused if the preview has expired or belongs to another connection. | Must |
| FR-72.1-15 | The preview is offered as a whole in Claude's approval, so the person approves the timeline once, not item by item. Claude's tool description tells it to show the preview table to the person before calling apply. | Must |
| FR-72.1-16 | `shift_dates`: move every date in a branch (a dream, goal or step and everything under it) by N days, forward or back. It always previews first and needs apply, like FR-72.1-14. | Should |
| FR-72.1-17 | `list_date_problems`: items with no date, children dated after their parent, items past their date that are not completed (the V49 Timeline "Date problems" list). Read tool. | Should |
| FR-72.1-18 | The 20-item limit of FR-72-19 does not apply to `apply_plan_changes`, which has its own limit of 100 changes per preview. | Must |

### 6.3 Phase 3: Supporting records

| ID | Requirement | Priority |
|---|---|---|
| FR-72.1-19 | `update_obstacle`: title, description, type, severity, solution, status (Open, In progress, Resolved, Accepted). Conflict and criticism fields stay out (BR-72-04). | Must |
| FR-72.1-20 | `add_helper`, `update_helper`, `link_helper` and `unlink_helper` (obstacle ↔ helper, help status and note, at most 10 per obstacle, V38). | Should |
| FR-72.1-21 | `add_partner` and `update_partner` (role, organization, contact details, support type, related items, status, notes). | Should |
| FR-72.1-22 | `draft_message` and `update_message` (audience, purpose, hook, problem, request, benefit, expected outcome, body, follow-up date) and `mark_message_sent`. VMS never sends the message itself. | Should |
| FR-72.1-23 | `add_review` and `update_review` (Daily, Weekly, Monthly, Quarterly; summary, completed, delayed, blocked, lessons, next actions). | Should |
| FR-72.1-24 | `add_progress_note`: a progress log entry on a task (before %, after %, note). | Could |

### 6.4 Phase 4: Archive, restore and undo

| ID | Requirement | Priority |
|---|---|---|
| FR-72.1-25 | A new scope `plan.archive`, shown on the consent page as a third choice, unticked: "Archive and restore items". It needs `plan.write`. | Must |
| FR-72.1-26 | `archive_item` and `restore_item` for vision areas, dreams, goals, steps, tasks, obstacles, helpers, partners and messages, using the app's archive and restore services. Archiving a parent first returns the app's archive impact (how many children go with it); Claude must show it before calling again with `confirmed: true`. | Must |
| FR-72.1-27 | `undo_change`: undoes one change made through Claude in the last 7 days, using the stored before values. Refused if the item changed again since then, with the newer change named. An applied timeline (FR-72.1-14) is undone as a whole. | Must |
| FR-72.1-28 | `list_my_changes`: the changes made through Claude in the last 7 days, newest first, with change IDs for `undo_change`. | Must |
| FR-72.1-29 | Account → Connected apps shows an **Undo** button next to each change under 7 days old, and a confirm dialog. | Must |

### 6.5 Consent, help and visibility

| ID | Requirement | Priority |
|---|---|---|
| FR-72.1-30 | The consent page lists what each choice allows, in plain words. Read: always. "Add and change items in my plan": add, edit, reorder, move, plan many at once. "Archive and restore items": archive and restore. | Must |
| FR-72.1-31 | People already connected with `plan.write` get the new edit tools at once (A-02). To get `plan.archive` they connect again; Connected apps says so. | Must |
| FR-72.1-32 | The help page lists the new prompts, including a timeline example: "Set target dates and priorities for D-001 to D-007 for the next 12 months, preview them, then save." | Should |
| FR-72.1-33 | `connector_changes` stores, per change, the fields changed with before and after values (no private fields), and the batch ID for applied previews. Rows older than 90 days are deleted. | Must |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-72.1-01 | Security | Every new tool goes through the owner-scoped services; one access sweep case per tool (user A cannot read, change, move into, archive or undo user B's items). A move refuses a target parent the caller does not own (404). |
| NFR-72.1-02 | Consistency | `apply_plan_changes` and `undo_change` of a batch are all or nothing. Optimistic checks: each item's `updatedAt` at preview time must match at apply time. |
| NFR-72.1-03 | Performance | Edit tools answer within 800 ms (p95); `apply_plan_changes` with 100 changes within 3 s (p95). |
| NFR-72.1-04 | Limits | Existing 60 calls a minute and 2,000 a day. Up to 100 changes per preview, 10 previews open per person, 20 archives per hour. |
| NFR-72.1-05 | Privacy | Before and after values never include BR-72-04 fields or another person's data. The undo store follows account deletion. |
| NFR-72.1-06 | Testing | Backend line coverage ≥ 94% and branch ≥ 75%; Sonar new-code gate; ControllerRulesTest, AccessControlSweepTests, RecordCopiesTest and EffectiveJavaRulesTest pass; flow tests for each phase, including the 12-month timeline of AC-72.1-01. |
| NFR-72.1-07 | Language | Consent page, Connected apps (Undo) and help page in Khmer, with rows in `docs/km-review-v72-1.csv`. |
| NFR-72.1-08 | Tool clarity | Each tool description names when to use it and when to use a different tool (for example, "for more than 3 items, use preview_plan_changes"). The tool list stays under about 40 tools so Claude can choose well. |

### Business rules

| ID | Rule |
|---|---|
| BR-72.1-01 | Claude can change through the connector only what the person can change in the app on their own plan. |
| BR-72.1-02 | No permanent delete, ever, through the connector (BR-72-03 kept for delete; it is relaxed only for archive and restore, behind `plan.archive`). |
| BR-72.1-03 | A batch of changes is saved only after the person has seen its preview in Claude and approved it. |
| BR-72.1-04 | All app rules apply unchanged: Blocked needs a reason, goal completion (rule 8), complex steps need tasks (rule 7), Today holds at most 3, a dream needs a vision area, a task needs title, owner, due date, priority and status. |
| BR-72.1-05 | Dates that break the parent-child order are allowed but reported as warnings, as the app's Timeline does (**Assumption**; Q-72.1-03). |
| BR-72.1-06 | Undo restores only fields the change set; it never overwrites a later change. |

### Decisions

| ID | Decision |
|---|---|
| D-72.1-01 | Batch planning uses preview then apply, not a single "set everything" call, so the person always sees the full timeline before it is saved. |
| D-72.1-02 | Archive gets its own scope because it hides items from the plan; edits stay under `plan.write`. |
| D-72.1-03 | Undo lasts 7 days and works from both Claude and the app. |
| D-72.1-04 | Taken while building: undoing an "added" change needs only `plan.write`, although it archives the new item, because it only takes back what Claude itself just added. Every connector write also clears the person's cached reads at once, so a read later in the same call, or after a rolled-back preview, is never stale. |
| D-72.1-05 | Taken while building: the help page's prompts avoid dream codes such as D-001, because the plain-words rule (FR-48-16) keeps that pattern out of interface text. The example reads "for all my dreams" instead. |

### Open questions

| ID | Question | Proposed answer |
|---|---|---|
| Q-72.1-01 | Do existing `plan.write` connections get the new edit tools without asking again? | Yes (A-02). The consent text in V72.0.0 already says "add and change items". |
| Q-72.1-02 | Is 100 changes per preview right? | Yes. A 12-month plan for seven dreams with goals and steps is about 60–90 items. |
| Q-72.1-03 | Should a child dated after its parent be refused, or only warned about? | Warn, as the app does, and list it in the preview. |
| Q-72.1-04 | Should archive be offered at all, or stay in the app only? | Offer it, behind its own unticked scope. |
| Q-72.1-05 | Should the private logs (BR-72-04) ever be reachable? | No, not in V72.1. A later BRD with its own consent. |
| Q-72.1-06 | Should Claude be able to change a dream's commitment (signed name, start date, first action)? | No. The commitment is the person's own pledge; it stays in the app. |
| Q-72.1-07 | How should dreams, goals and steps get a start date? (a) A real start date field (FR-72.1-34 to 37). (b) Target dates only; start dates live on tasks. (c) No field: an item starts when its earliest task starts. | (a). It is the only option that lets Claude save a roadmap before the tasks exist, and it matches what the person plans. About 1 day, against about half a day for (b) or (c). |

---

## 8. User Acceptance Criteria

| ID | Scenario | Expected |
|---|---|---|
| AC-72.1-01 | In claude.ai: "Set target dates and priorities for D-001 to D-007 for 12 months starting 21 Dec 2026, add 3–5 goals to each with dates, preview, then save" | One preview table with old → new values and any date warnings. After one approval, every dream, goal and date is saved and visible in VMS. Connected apps lists one batch |
| AC-72.1-02 | "Change D-004's status to Paused and its target date to December 2028" | The dream is Paused with the new date |
| AC-72.1-13 | In claude.ai: "Apply my roadmap: D-002 starts 22 Mar 2027 and ends 15 Aug 2027; its goal G-010 starts 22 Mar and ends 20 Jun; step S-031 starts 22 Mar and ends 18 Apr; task T-120 starts 22 Mar, due 28 Mar" | Each item shows the new start and target or due dates in the app and on the Timeline |
| AC-72.1-14 | Set a step's start date after its target date, from Claude and in the app | Refused with "The start date must be on or before the target date." |
| AC-72.1-03 | "Rename goal G-012 to *Pass the AWS Associate exam* and make it critical" | Title and priority change; nothing else does |
| AC-72.1-04 | "Mark goal G-003 completed" while it has open tasks | Refused with the app's message; with the person's confirmation in chat and `confirm_override`, completed and marked as a manual override |
| AC-72.1-05 | "Move the step *Learn Docker* from D-002's goal to D-006's goal" | The step moves; both goals' progress is recalculated |
| AC-72.1-06 | "Push everything under D-005 back by 30 days" | A preview of every changed date; after approval all dates move by 30 days |
| AC-72.1-07 | "Undo the last change" and Undo in Connected apps | The previous values come back. An undo after a newer change is refused, naming it |
| AC-72.1-08 | Connected with `plan.write` only: "Archive D-007" | Refused: Claude may not archive; connect again and tick "Archive and restore items" |
| AC-72.1-09 | With `plan.archive`: "Archive D-007", then "Restore D-007" | First shows how many goals, steps and tasks go with it; after confirmation it is archived; restore brings it back |
| AC-72.1-10 | User A asks to change, move into, archive or undo user B's item by code | Not found; nothing changes |
| AC-72.1-11 | Apply a preview after changing one of its items in the app | Nothing saved; the changed item is named |
| AC-72.1-12 | CI on the V72.1 commit | Backend verify (coverage ≥ 94% lines, ≥ 75% branches), frontend tests and build, Sonar gate all pass |

---

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Content | Requirements | Estimate |
|---|---|---|---|
| 1a | Claude's request: `update_dream`, `update_goal`, `update_step` and task start date; start date field on dreams, goals and steps in the app and API | FR-72.1-03 to 06, FR-72.1-34 to 36 | 1 day |
| 1b | The rest of phase 1: vision area edits, add dream and area, reorder, move, progress, Timeline and Excel start dates; change values stored | FR-72.1-01, 02, 07 to 12, 33, 37 | 1 day |
| 2 | Timeline preview and apply, date shift, date problems | FR-72.1-13 to 18 | 1 day |
| 3 | Obstacles, helpers, partners, messages, reviews, progress notes | FR-72.1-19 to 24 | 1 day |
| 4 | `plan.archive`, archive and restore, undo, Connected apps Undo, consent and help updates | FR-72.1-25 to 32 | 1 day |
| UAT | Run `docs/UAT_V72_1.md` in claude.ai, starting with the 12-month timeline | AC-72.1-01 to 14 | `[TBC]` |

**Build status (19 Dec 2026):** phases 1a, 1b, 2, 3 and 4 are built, frontend and backend. Backend verify passed
(coverage 94.69% of lines, 76.89% of branches); the frontend's 245 test files pass. Not yet committed.

Each phase ships on its own. After phase 1, Claude can correct anything in the plan tree. After phase 2, it can save a
whole timeline in one approval.

---

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-72.1-01 | Claude makes a wide change the person did not intend | Medium | High | Preview before every batch; Claude asks before each call; undo for 7 days; archive needs its own scope; no delete |
| R-72.1-02 | Too many tools make Claude pick the wrong one | Medium | Medium | Clear descriptions with "use X instead" hints; one `update_*` per record kind rather than one per field; under about 40 tools (NFR-72.1-08) |
| R-72.1-03 | A batch partly saves and leaves the plan inconsistent | Low | High | One transaction; optimistic checks; all-or-nothing undo |
| R-72.1-04 | Text inside a record tells Claude to archive or change items (prompt injection) | Low | Medium | Approval in Claude for every write; archive needs `plan.archive`; undo; server-side rules |
| R-72.1-05 | Undo data grows large | Low | Low | Only changed fields stored; rows deleted after 90 days |

---

## 11. Project Team

### Project Team Structure

| Role | Name | Responsibility |
|---|---|---|
| Product Owner | `[TBC]` | Answers Q-72.1-01 to 07; runs UAT |
| Developer | Claude Code | Builds phases 1 to 4, tests and documents |
| Security reviewer | `[TBC]` | Reviews the threat model update, archive scope and undo |
| Khmer reviewer | `[TBC]` | Reviews `docs/km-review-v72-1.csv` |

### Stakeholders

| Stakeholder | Interest |
|---|---|
| VMS users who plan in Claude | Build, correct and maintain the whole plan from a conversation |
| Coaches | No change; coach access stays read-only in VMS |
| Admins | Can still turn the connector off; new events appear in the security log |

---

## 12. Project Sign Off Sheet

### Signatories

| Role | Name | Signature | Date |
|---|---|---|---|
| Product Owner | `[TBC]` | | |
| Security reviewer | `[TBC]` | | |

### Deliverables Accepted

`[TBC]`: deliverables 1 to 7, to be ticked after UAT.

### User Acceptance Criteria Met

`[TBC]`: AC-72.1-01 to AC-72.1-14, to be ticked after UAT.

### Project Closure

`[TBC]`.
