# BRD detail – V42: Follow-up actions: turn any obstacle, helper or message into a tracked next step

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V42 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Executive summary | **Short answer: partly.** Today a participant can turn a **helper on an obstacle**, a **partner** or a **communication message** into **one** task or step, and that item's status then follows the task (V38.9 to V38.12). Four things are missing:<br>**#:** G1 · **Gap:** **An obstacle itself cannot become an action.** Only its helpers can. The obstacle's *Solution* and the partner-conflict *Next action* are free text with no task behind them · **Effect today:** An obstacle with no helper, or one the participant will solve alone, has no tracked next step. Its status never moves on its own<br>**#:** G2 · **Gap:** **One action per item, ever.** The server refuses a second one ("It already has an action") · **Effect today:** When the first follow-up is done and the partner has not replied, there is no tracked second follow-up. The participant writes it somewhere else or forgets<br>**#:** G3 · **Gap:** **A message's follow-up date and its task are separate.** Get help (BRD 39) step 4 saves a follow-up date on the message, but no task. The action dialog defaults the date to 7 days, not the follow-up date · **Effect today:** The follow-up date shows nowhere in Today, the Tasks board or reviews, so it is easy to miss<br>**#:** G4 · **Gap:** **No way back.** A task or step made from an obstacle, helper, partner or message does not say so (`TaskItemResponse` has no source). The record detail (BRD 41) cannot show "Created from" · **Effect today:** When the task comes up, the participant cannot see why it exists or open the message it follows up<br>V42 adds **follow-up actions**: one shared way to add a next action, as a task or step, to any **obstacle**, **obstacle helper**, **partner** or **message**.<br>- Each source can have **several actions over time**, with at most one open at a time.<br>- Each action **links back** to its source.<br>- The source's status follows its open action, using the V38 rules for helpers, partners and messages, and new rules for obstacles. |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 1. Current state (code at `f95f64c`) | **Source:** Obstacle · **Can it become a task or step?:** **No** (only through its helpers) · **Where in the UI:** – · **Status follows the action:** – · **Limit:** –<br>**Source:** Helper on an obstacle · **Can it become a task or step?:** Yes (V38.9) · **Where in the UI:** Obstacle form, Helpers page, Get help step 3 for resources · **Status follows the action:** Help status: added → Asked, In progress → Helping, Completed → Done (`PlanActionSync`) · **Limit:** One per helper link (`obstacle_helpers.action_task_id / action_step_id`)<br>**Source:** Helper with no obstacle · **Can it become a task or step?:** No (the action belongs to the helper *on an obstacle*) · **Where in the UI:** – · **Status follows the action:** – · **Limit:** –<br>**Source:** Partner · **Can it become a task or step?:** Yes (V38.10) · **Where in the UI:** Partners page · **Status follows the action:** To Contact → Contacted (In progress), → Active (Completed) · **Limit:** One per partner (`partners.action_*`)<br>**Source:** Message · **Can it become a task or step?:** Yes (V38.10) · **Where in the UI:** Communication Builder · **Status follows the action:** Draft → Sent, Sent → Followed Up (Completed) · **Limit:** One per message (`communication_messages.action_*`)<br>**Source:** Message follow-up date · **Can it become a task or step?:** No · **Where in the UI:** Get help step 4, Communication Builder · **Status follows the action:** – · **Limit:** –<br>Code involved: `HelperActionService`, `PlanActionService`, `PlanActionSync` (called from `ProgressCalculator`, with `action_status_seen` so a status set by hand stays until the action's status changes), `ActionDialog` and `HelperActionDialog` in `components/obstacles/HelperAction.tsx`, and the endpoints `POST /api/v1/obstacles/{id}/helpers/{helperId}/action`, `POST /api/v1/partners/{id}/action` and `POST /api/v1/communication-messages/{id}/action`. |

## 3. Business Objectives

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| Executive summary › Expected benefits | - Every obstacle can end in a tracked next step, so fewer obstacles stay Open with nothing happening.<br>- Follow-ups after no reply are tracked, so fewer requests are dropped.<br>- Follow-up dates appear where the participant plans the day (Today, the Tasks board, reviews).<br>- Every follow-up task explains itself, so the participant can act on it without searching. |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

16 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FU-FR-01` | `follow_up_actions` table and `FollowUpService` per D-42-1, for the sources OBSTACLE, OBSTACLE_HELPER, PARTNER and MESSAGE · **Priority:** Must | Functional requirements | Built |
| `FU-FR-02` | V114 copies every existing helper, partner and message action into `follow_up_actions`, with the same task or step and `status_seen`. The counts are checked by a migration test · **Priority:** Must | Functional requirements | Built |
| `FU-FR-03` | `POST /api/v1/follow-ups` (`sourceType`, `sourceId`, `kind`, `title`, `owner`, `priority`, `date`, `stepId` or `goalId`) creates the task or step and the link. It uses the existing task and step validation (rules 4, 5 and 7) · **Priority:** Must | Functional requirements | Built |
| `FU-FR-04` | `GET /api/v1/follow-ups?sourceType=&sourceId=` lists a source's actions, newest first, with each one's title, kind, status, due or target date and record id · **Priority:** Must | Functional requirements | Built |
| `FU-FR-05` | Up to 10 actions per source; a new one is refused while one is open (D-42-3), with HTTP 422 and a message naming the open action · **Priority:** Must | Functional requirements | Built |
| `FU-FR-06` | The three V38 action endpoints keep their request and response shapes and call `FollowUpService` · **Priority:** Must | Functional requirements | Built |
| `FU-FR-07` | Obstacle status sync per D-42-4: Open → In Progress when an action is added; the Resolve suggestion when it is completed; nothing automatic beyond that · **Priority:** Must | Functional requirements | Built |
| `FU-FR-08` | Obstacle default title and place per D-42-5 · **Priority:** Must | Functional requirements | Built |
| `FU-FR-09` | Message actions default their date to the follow-up date (D-42-6) · **Priority:** Must | Functional requirements | Built |
| `FU-FR-10` | Get help step 4 offers "Add a follow-up task on {date}", ticked by default, and creates the action when Done is pressed · **Priority:** Should | Functional requirements | Built |
| `FU-FR-11` | `source` on task and step responses; **Created from** in the record detail; a source icon and tooltip on board cards and table rows (D-42-7) · **Priority:** Must | Functional requirements | Built |
| `FU-FR-12` | `FollowUpActions` on the obstacle form, obstacle list and board, Helpers page, Partners page and partner detail, and the Communication Builder (D-42-8) · **Priority:** Must | Functional requirements | Built |
| `FU-FR-13` | Tasks page filter **Follow-ups only** (tasks with a source), and a "Follow-ups due" group on Today · **Priority:** Should | Functional requirements | Built |
| `FU-FR-14` | Archiving and deleting per D-42-9 · **Priority:** Must | Functional requirements | Built |
| `FU-FR-15` | Excel Source column per D-42-11 · **Priority:** Should | Functional requirements | Built |
| `FU-FR-16` | Coach read-only view of sources and follow-ups (D-42-10) · **Priority:** Must | Functional requirements | Built |

### 6.39 Decision register, V1 to V70 (current system only)

11 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-42-1` | **One follow-up model.** A new table `follow_up_actions` links a source to the task or step that acts on it. Sources: `OBSTACLE`, `OBSTACLE_HELPER` (a helper on an obstacle), `PARTNER`, `MESSAGE`. Each row holds the source type and id, `task_id` or `step_id` (exactly one), `created_at`, and `status_seen` (the V38 `action_status_seen` rule). One service, `FollowUpService`, makes and links actions for every source | Decisions recorded by this BRD | In force |
| `D-42-2` | **Existing actions move, nothing is lost.** Migration V114 copies every `action_task_id / action_step_id` from `obstacle_helpers`, `partners` and `communication_messages` into `follow_up_actions`. The old columns are kept but no longer written (the precedent is `requiredPartnerId` in V38). The three V38 endpoints stay and call `FollowUpService`, so existing clients keep working | Decisions recorded by this BRD | In force |
| `D-42-3` | **Many actions over time, one open at a time.** A source may have up to 10 follow-up actions. A new one is refused while another is still open (not Completed and not archived), with a message naming it. This allows a second follow-up after no reply, and prevents duplicates | Decisions recorded by this BRD | In force |
| `D-42-4` | **Status follows the open action.** `PlanActionSync` reads the source's open action, or, if none is open, its latest. The rules for helpers, partners and messages do not change. **Obstacles (new):** adding an action moves Open → In Progress. Completing it **suggests** Resolved with a flag and a **Resolve** button, and never resolves on its own, because only the participant knows whether the obstacle is gone (the same pattern as rule 11). A status set by hand stays until the action's status changes (`status_seen`) | Decisions recorded by this BRD | In force |
| `D-42-5` | **Obstacles as a source.** "Add next action" on an obstacle (form, list row, board card and the record detail's Obstacles panel). Default title: the obstacle's Solution, else its partner-conflict Next action, else "Remove: {obstacle title}". Default place: a task on the obstacle's step (for an obstacle on a task, that task's step); a step goes in the same goal, just before that step (the V38.9 rule). A partner conflict with no step (D-17-1 exception) uses the place picker | Decisions recorded by this BRD | In force |
| `D-42-6` | **Follow-up dates become tasks.** Creating an action from a message defaults its due date to the message's follow-up date, when one is set and in the future. In Get help step 4, **"Add a follow-up task on {date}"** is ticked by default (Q-42-2). Saving makes the follow-up action with that date, so the follow-up shows in Today, the Tasks board and reviews. Changing the task's due date later does not change the message's follow-up date | Decisions recorded by this BRD | In force |
| `D-42-7` | **Every action links back.** `TaskItemResponse` and `VisionStepResponse` gain `source` (`type`, `id`, `code` if any, `label`, `archived`). The record detail (BRD 41 §5.1) shows **Created from** with a link to the source, at the top of the Details panel. Board cards and table rows show a small source icon with the label in its tooltip | Decisions recorded by this BRD | In force |
| `D-42-8` | **One shared control.** The `FollowUpActions` component appears on every source. It shows the open action (title, status, due date, link to its record detail), the earlier actions (collapsed), and **Add task** / **Add step**, which open the existing `ActionDialog` with the D-42-5 and D-42-6 defaults. When an action is open, the buttons are replaced by "Next follow-up can be added when this one is done" | Decisions recorded by this BRD | In force |
| `D-42-9` | **Archiving.** Archiving a source keeps its actions. Their tasks and steps show "(archived)" next to the source, and status sync for that source stops. Archiving or deleting the task or step leaves the link as history and frees the source for a new action. Permanently deleting a source removes its links, not the tasks | Decisions recorded by this BRD | In force |
| `D-42-10` | **Scope and access.** Everything is scoped to the participant (rule 13). A coach sees the source labels and the follow-up list read-only (rule 14) and cannot add actions. The AI is not changed: Get help's FOLLOW_UP mode (BRD 40) still suggests the date and note, and V42 only adds the task | Decisions recorded by this BRD | In force |
| `D-42-11` | **Excel.** The Tasks and Steps sheets gain a read-only **Source** column (for example "Message: Ask Dr Lim for the dataset"). Import ignores it, so a re-import never makes or breaks a link | Decisions recorded by this BRD | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 2. User flows | **F1 – Obstacle to next action (G1).** Obstacles → open "No access to the survey data" → **Add next action** → Task, title "Request data access from the ethics office" (from Solution), on step S-007, due in 7 days → Save. The obstacle moves to In Progress. When the task is completed, a flag says "Task done. Is the obstacle resolved?" with a **Resolve** button.<br>**F2 – Second follow-up (G2).** Message "Ask Dr Lim for the dataset" (Sent) has the completed action "Follow up with Dr Lim". No reply yet. The message shows **Add task** again. The new task "Second follow-up with Dr Lim" is due on the message's follow-up date. Completing it moves the message to Followed Up.<br>**F3 – Get help to a dated task (G3).** Get help step 4: follow-up date 13 Dec, with "Add a follow-up task on 13 Dec" ticked → **Done**. A task "Follow up: {request subject}" appears on the obstacle's step, due 13 Dec, linked to the message.<br>**F4 – Why does this task exist? (G4).** The Tasks board card shows a message icon; the tooltip says "From message: Ask Dr Lim for the dataset". In the record detail, Details → **Created from** links to the message. |
| Data and API changes | - **V114** `follow_up_actions`:<br>- columns: `id`, `user_id`, `source_type VARCHAR(20)`, `source_id BIGINT`, `task_id` (FK `task_items`, ON DELETE SET NULL), `step_id` (FK `vision_steps`, ON DELETE SET NULL), `status_seen VARCHAR(20)`, `created_at`<br>- checks: `source_type IN ('OBSTACLE','OBSTACLE_HELPER','PARTNER','MESSAGE')`, and exactly one of `task_id` / `step_id` set at creation<br>- indexes on (`user_id`, `source_type`, `source_id`), `task_id` and `step_id`<br>- copies the V108 and V109 action columns into the new table<br>- `OBSTACLE_HELPER.source_id` is the `obstacle_helpers` row id, so a helper on two obstacles keeps two separate action lists.<br>- New: `POST /api/v1/follow-ups`, `GET /api/v1/follow-ups`.<br>- Changed responses: `TaskItemResponse.source`, `VisionStepResponse.source`; `ObstacleResponse` gains `followUps` (open action and count).<br>- Unchanged: the three V38 action endpoints. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FU-NFR-01` | No N+1 queries: task, step and obstacle lists load sources in one query per list (checked by a Hibernate statistics test on 200 tasks) | Non-functional requirements | Built |
| `FU-NFR-02` | Status sync stays inside the existing `ProgressCalculator` transaction; one save never runs the sync twice | Non-functional requirements | Built |
| `FU-NFR-03` | Every new endpoint is user-scoped and returns 404 for another user's source or action (`AccessControlSweepTests`) | Non-functional requirements | Built |
| `FU-NFR-04` | WCAG 2.2 AA: the source icon has an accessible name; the Resolve flag action is keyboard reachable and stays until it is closed (BRD 41 §5.3) | Non-functional requirements | Built |
| `FU-NFR-05` | New interface text has Khmer drafts in `km-review-v42.csv` | Non-functional requirements | Built |
| `FU-NFR-06` | Backend coverage stays at 94% or more, and the Sonar new-code gate passes | Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

9 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FUC-01` | An obstacle with no helpers can get a task or step; the obstacle moves to In Progress; completing the task offers Resolve and does not resolve it alone | Acceptance criteria | Built; UAT result not recorded |
| `FUC-02` | A message whose action is completed can get a second action; while that one is open, a third is refused with a message naming it | Acceptance criteria | Built; UAT result not recorded |
| `FUC-03` | Every helper, partner and message action that existed before V114 is still linked, and its status still follows | Acceptance criteria | Built; UAT result not recorded |
| `FUC-04` | A message action defaults to the message's follow-up date; Get help with the box ticked creates a task on the follow-up date | Acceptance criteria | Built; UAT result not recorded |
| `FUC-05` | A task made from any source shows **Created from** in the record detail and a source icon on its card, and both link to the source | Acceptance criteria | Built; UAT result not recorded |
| `FUC-06` | Archiving the source keeps the task and shows "(archived)"; archiving the task frees the source for a new action | Acceptance criteria | Built; UAT result not recorded |
| `FUC-07` | A coach sees sources and follow-ups but no Add buttons; another participant gets 404 | Acceptance criteria | Built; UAT result not recorded |
| `FUC-08` | The Excel export shows the Source column; re-importing it changes no links | Acceptance criteria | Built; UAT result not recorded |
| `FUC-09` | Backend and frontend builds and tests pass, with coverage at 94% or more | Acceptance criteria | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 10, 2026 |
| Document control | This is draft 42.0.0. It keeps every requirement in BRD 41.0.2 and the earlier BRDs. It builds on the V38.9, V38.10 and V38.12 actions, which already let a helper, a partner or a message get one task or step. V42 does not replace them. It closes the gaps found in the review below:<br>- an obstacle cannot be acted on directly<br>- every item is limited to one action<br>- a message's follow-up date is not used for its task<br>- a task or step does not show where it came from<br>**Item:** Document · **Value:** Business Requirements Document (BRD) – Follow-up actions addendum<br>**Item:** Version · **Value:** 42.0.2 – Built<br>**Item:** Parent documents · **Value:** BRD 38.9 (helper actions, `obstacle_helpers.action_task_id/action_step_id`, V108), BRD 38.10 (partner and message actions, V109, `PlanActionService`), BRD 38.12 (helper → partner → message → follow-up, V110), `PlanActionSync` (status follows the action), BRD 39 (Get help, D-39-7 each step saves what it has, Q-39-1 three-day follow-up), BRD 40 (Get help assistant, FOLLOW_UP mode), BRD 41 (record detail §5.1), BRD 17 (D-17-1 obstacles sit on a step or task), CLAUDE.md business rules 4 to 13<br>**Item:** Business owner · **Value:** To be confirmed<br>**Item:** Product owner · **Value:** To be confirmed<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 42.0.2 (all phases built) · **Change:** Built in full on 10 Dec 2026. Clarified during build: (1) **D-42-1/D-42-2 changed:** each source keeps its V38 action columns as its *current* action (obstacles get the same three columns in V114), and `follow_up_actions` records every action ever made plus the link back from a task or step. This keeps `PlanActionSync` and the three V38 endpoints exactly as they were and lowers migration risk; the old columns are therefore still written, and Q-42-6 no longer applies; (2) "Created from" and source icons come from one call, `GET /api/v1/follow-ups` (all of the caller's follow-ups), instead of a `source` field on task and step responses, so the cached task and step lists never go stale when a source is renamed or archived (FU-FR-11 met through that call); (3) the obstacle action is made through `POST /api/v1/follow-ups` with `sourceType: OBSTACLE`; there is no `POST /obstacles/{id}/action`, because ObstacleController is at its collaborator limit (V33 rule); (4) business rule errors (one open action, at most 10, closed obstacle) answer HTTP 400 like every other rule in the app, not 422; (5) for a helper on an obstacle, `source_id` is the helper and `parent_id` the obstacle, so the history survives the obstacle's helper links being saved again; (6) the Resolve suggestion opens the obstacle (resolving needs a root cause, V19) rather than resolving from the flag; (7) the thank-you message suggestion is not built (not in the approved scope); (8) the Get help follow-up task needs the obstacle's step; an obstacle with no step gets no follow-up task, and the summary then lists none; (9) the V114 copy is checked by the migration running on every test database and by `FollowUpFlowTests.theMigrationTableHoldsOneRowPerAction`; there is no fixture of pre-V114 data · **Author:** Dev<br>**Version:** 42.0.1 · **Change:** Q-42-1 to Q-42-6 answered by the product owner on 10 Dec 2026, all as proposed · **Author:** PO<br>**Version:** 42.0.0 · **Change:** First draft, from the product owner's question of 10 Dec 2026: "Can any obstacle, helper or communication become a follow-up next action, as a task or step?" Findings come from the code at commit `f95f64c` · **Author:** BA |
| Implementation phases | **Phase:** 1 · **Content:** V114, `FollowUpService`, the V38 endpoints moved onto it, `PlanActionSync` reading `follow_up_actions`, migration and access tests · **Behaviour change:** None visible: the same one action per item<br>**Phase:** 2 · **Content:** Several actions per source (D-42-3), `POST`/`GET /follow-ups`, obstacle source and obstacle status sync (D-42-4, D-42-5) · **Behaviour change:** Obstacles get actions; second follow-ups allowed<br>**Phase:** 3 · **Content:** `source` on responses, **Created from** in the record detail, source icons on cards and rows · **Behaviour change:** Every action links back<br>**Phase:** 4 · **Content:** `FollowUpActions` on every source page; message date defaults; Get help step 4 checkbox · **Behaviour change:** One control everywhere<br>**Phase:** 5 · **Content:** Tasks "Follow-ups only" filter, Today group, Excel Source column, `UAT_V42.md`, `km-review-v42.csv`, user guide, CHANGELOG · **Behaviour change:** Follow-ups easy to find |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-42-1` | Should completing an obstacle's action resolve the obstacle automatically? · **Proposed answer:** No. Suggest it with a Resolve button (D-42-4); only the participant knows whether the obstacle is really gone | Open questions | Proposed answer; product owner to confirm |
| `Q-42-2` | Should Get help's "Add a follow-up task" be ticked by default? · **Proposed answer:** Yes. A follow-up date with no task is the gap this BRD closes; the participant can untick it | Open questions | Proposed answer; product owner to confirm |
| `Q-42-3` | Allow more than one open action per source? · **Proposed answer:** No. One open at a time keeps the source status clear and stops duplicates; up to 10 over time | Open questions | Proposed answer; product owner to confirm |
| `Q-42-4` | Should a helper with no obstacle (Helpers page) be a source too? · **Proposed answer:** Not in V42. A helper's action is about a specific obstacle; a standalone helper can become a partner, and partners are sources | Open questions | Proposed answer; product owner to confirm |
| `Q-42-5` | Should reviews (the Reviews page) and journal entries become sources later? · **Proposed answer:** Out of scope. The same table can take new source types in a later BRD | Open questions | Proposed answer; product owner to confirm |
| `Q-42-6` | Drop the old V108/V109 action columns? · **Proposed answer:** Not in V42. Keep them unused for one release, then drop in a cleanup migration | Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
