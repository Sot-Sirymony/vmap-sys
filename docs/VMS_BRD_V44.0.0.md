# BRD – Convert to Next Action (Obstacles, Helpers, Communications)

Dec 12, 2026

## Document control

This is version 44.0.0. The product owner's draft is kept as written in
[`VMS_BRD_V44 – Convert to Next Action (Obstacles, Helpers, Communications).md`](VMS_BRD_V44%20%E2%80%93%20Convert%20to%20Next%20Action%20(Obstacles%2C%20Helpers%2C%20Communications).md).
It was titled "V42" and written against the V25 dashboard, without BRDs V26 to V41. Its FR, US, AC and NFR numbers
are kept here. This document records what the system already had, the decisions taken, and what V44 built.

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Convert to Next Action |
| Version | 44.0.1 – Approved and built |
| Parent documents | The product owner's V44 draft; BRD 42.0.2 (follow-up actions); BRD 41 (record detail); BRD 39 and 40 (Get help); BRD 38.9 to 38.12 (helper, partner and message actions); BRD 19 (root cause to resolve, V19) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 44.0.1 | The six remaining gaps closed (section 5), at the product owner's request of 12 Dec 2026 | Dev |
| 44.0.0 | Gap check against the code at `59a8cd8`, decisions D-44-1 to D-44-4 taken by the product owner on 12 Dec 2026, and the build of every Partial or Missing item | BA / Dev |

---

## 1. Gap check (code at `59a8cd8`)

| Draft requirement | Before V44 | Rating |
| --- | --- | --- |
| FR-01, FR-04 to FR-06: convert an obstacle, helper (partner) or communication; two-way links | Built in BRD 42 (`follow_up_actions`, "Created from", source icons) | Exists |
| FR-02, FR-10 to FR-16: pre-filled form with rule-based suggestions | Obstacles used their Solution; partners "Contact {name}"; dates 7 days | Partial |
| FR-03: "Single task" or "Task with steps" (2 to 10) | No checklist inside a task | Missing |
| FR-05: count and list of open actions on the source | The current action only | Partial |
| FR-07: converting never changes the source's status | Contradicts V38/V42 (status follows) | Conflict → D-44-1 |
| FR-08: Undo after converting | None | Missing |
| FR-20 to FR-23: contact log with agreed points, last contact, timeline | The message builder only (outgoing drafts) | Missing |
| FR-30, FR-31: "Is it resolved?" Yes / Not yet / Add next action; tasks leave Blocked | A flag that opened the obstacle | Partial |
| FR-32: after a partner follow-up, log the contact and update the stage | None | Missing |
| FR-33: "No next action" flags; Blocked KPI caption | None | Missing |
| FR-34, NFR-05, AC-09: coach read-only, 403 | Coach views are read-only; other users' data answers 404 (V33 rule) | Exists, with 404 |
| UX: Next up source line; dashboard links | "Created from" in the record detail only | Partial |
| Rollout: feature flags at 10% | No flag system | Decided → D-44-4 |

## 2. Decisions recorded by this BRD

| ID | Decision |
| --- | --- |
| D-44-1 | **Status still follows the action** (V38/V42). Adding a helper action sets To ask → Asked; adding an obstacle action sets Open → In progress; statuses follow the task as it moves. FR-07 is superseded. |
| D-44-2 | **A new contact log**, separate from the message builder: `contact_logs` and `contact_points`, shown as a timeline on the partner page with **Log contact**. The message builder is unchanged. |
| D-44-3 | **Yes asks for the root cause.** "Is it resolved?" → Yes opens a short root-cause field (V19 needs one), then resolves. FR-31 is met through that path. |
| D-44-4 | **No feature flags.** V44 ships to everyone after UAT, like BRDs 26 to 43. The rollout section and its 10% steps are not built. |
| D-44-5 | **"Steps" inside a task are called Checklist** in the app, so they are not confused with plan steps. The convert dialog says "Task with steps". |
| D-44-6 | **A checklist does not change task progress** (the draft's open question). The app shows "2 of 3 done". |
| D-44-7 | **Undo stays 8 seconds in the flag** (the draft's open question about 5 s on mobile; WCAG 2.2.1). The server allows it for 2 minutes, only for the source's newest action while its task is untouched, and puts the source's earlier action and status back. |
| D-44-8 | **Access stays 404, not 403**, for another user's records (AC-09, NFR-05): V33 and the access sweep answer 404 everywhere, so a record's existence is not revealed. Coaches see no convert, log or prompt controls. |

## 3. What V44 built

| Requirement | Built as |
| --- | --- |
| FR-02, FR-10 to FR-16 | `utils/nextActionSuggestion.ts`: templates for all nine obstacle types (the BRD's four, plus five in the same pattern), partner stages, and message follow-up dates. A Solution the user wrote still wins. |
| FR-03 | `task_checklist_items` (V115), `TaskChecklistService`, `GET/PUT /api/v1/tasks/{id}/checklist`, `GET /api/v1/tasks/checklist-counts`; **Task with steps** in the convert dialog (sent with the conversion, one transaction); **Checklist** in the record detail (tick, reorder, add, remove); "2/3" on board cards. |
| FR-05, FR-33 | "No next action" in the Obstacles and Partners lists and on obstacle board cards; Obstacles filter **Next action → No next action** (`?nextAction=none`); dashboard counts `obstaclesWithoutNextAction` and `partnersWithoutNextAction`; Blocked KPI caption "{n} with no next action"; Insights links. |
| FR-08 | `follow_up_actions.previous_status` (V115), `FollowUpUndoService`, `DELETE /api/v1/follow-ups/{id}`; "Task created from {source}. Undo" after converting an obstacle, partner or message. |
| FR-20 to FR-23 | `contact_logs`, `contact_points`, `partners.last_contact_on` (V115); `ContactLogService`; `GET/POST /api/v1/contact-logs`, `DELETE /api/v1/contact-logs/{id}` (archive); ticked points become tasks (follow-ups of type `CONTACT_POINT`); **Log contact** on the partner page and in the partner menu; timeline newest first; "Move to Contacted". |
| FR-30, FR-31 | `NextActionPromptProvider`: after an obstacle's follow-up is completed (Tasks board, record detail, Next up), "Is {obstacle} resolved?" Yes / Not yet (3 days, once per session) / Add next action (`/obstacles?act={id}`). Resolving an obstacle moves its Blocked task to In progress when no other open obstacle remains on it (server side, any path). |
| FR-32 | After a partner or agreed-point follow-up is completed: "Done. Log how the contact went?" → the partner page opens Log contact. |
| UX Next up | "From obstacle: …" under each follow-up task on the dashboard. |
| NFR-06, NFR-07 | Conversion with its checklist, undo and contact logging each run in one transaction; each is logged (user, source, task) in the server log. |

## 4. Acceptance criteria status

| ID | Status |
| --- | --- |
| AC-01 | Met; the Skill template is "Book one session to learn {obstacle}", 7 days. |
| AC-02 | Met (checklist of steps inside the task). |
| AC-03 | Met; "Follow up with {name}" in 3 days (partners have no follow-up date of their own; messages do). |
| AC-04 | Met. |
| AC-05 | Met (BRD 42 "Created from"). |
| AC-06 | Met, with the root cause asked on Yes (D-44-3). |
| AC-07 | Met (server rule). |
| AC-08 | Met. |
| AC-09 | Met with 404 instead of 403 (D-44-8). |
| AC-10 | Met; Undo in the flag for 8 seconds (D-44-7). |

Success metrics need analytics the app does not collect yet; they are not built.

## 5. Remaining gaps closed in 44.0.1

| Gap | Built as |
| --- | --- |
| FR-05: the list of a source's actions | **Actions (n)** next to each obstacle's, partner's and message's next action opens every action it has had, newest first, with status, date and a link. One request per page (`GET /api/v1/follow-ups`). |
| UX Insights: actions on dashboard rows | The dashboard summary lists up to five obstacles (most severe first) and five partners (longest without contact first) with no next action. The Insights tabs show them with **Convert** (`/obstacles?act=`), **Create follow-up** (`/partners?act=`) and **Log contact** (`/partners/{id}?log=1`); a read-only view hides the actions. |
| NFR-07: audit of answers | `follow_up_events` (V116): one row per conversion (CREATED), undo (UNDONE) and answer to "Is it resolved?" (RESOLVED, NOT_YET, ADD_NEXT), with user, time, source and task or step; written in the same transaction, and to the server log. `POST /api/v1/follow-ups/{id}/answers`. |
| UX Task form: "From" | The task edit form shows **From** (read-only, with a link) for a follow-up task. |
| FR-16: dates in agreed points | Typing a point fills its due date from a date stated in it ("by Friday", "20 Dec", "tomorrow", "in 5 days", "next week", "2026-12-20", "20/12/2026"); a date set by hand wins. English words only. |
| FR-34: the coach view | **Next actions** on the coach's participant page: the "No next action" counts and each follow-up with its source and status, read-only, from `GET /api/v1/coach/participants/{id}/next-actions` (coach permission and the D-6 cohort check). |
