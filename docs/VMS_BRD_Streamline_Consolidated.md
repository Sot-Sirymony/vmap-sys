# BRD – Streamline review (consolidated, as built)

Dec 12, 2026

## Document control

This document brings together, in one place, every requirement for the **Streamline review** as it is built today
(commit `f5f3d12`). It replaces nothing. BRD 27, BRD 30 and BRD 32 stay the source documents, and every requirement
ID below keeps its original number so it can be traced back. Where a later BRD or a build note changed an earlier
rule, this document states the rule that is **in force now** and says what it replaced.

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Streamline review, consolidated |
| Version | Streamline 1.0 (consolidates 27.0.3, 30.0.0, 32.0.0 with build notes) |
| Source documents | [BRD 27](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v70.0.0.md) (the review), [BRD 30](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v70.0.0.md) (AI assistant), [BRD 32](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v70.0.0.md) (speed, ease, automation) |
| Related documents | BRD 9 (AI consent, daily limit, monthly cap; D-6 coach read access), BRD 15 (page assistant), BRD 17 (D-17-2 dreams and goals describe outcomes), BRD 23 (D-23-3 admins never see plan data), BRD 33 (`/api/v1` controller standard), BRD 37 (sidebar groups), BRD 41 (task activity) |
| Business owner | To be confirmed |
| Product owner | To be confirmed |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| Streamline 1.0 | First consolidated version, written from the three source BRDs, their build notes, the CHANGELOG and the code at `f5f3d12` | BA |

---

## Executive summary

VMS helps a user **build** a plan (Vision Area → Dream → Goal → Step → Task) and **track** it. Without Streamline, a
plan only grows: nothing asks whether a step should exist at all.

The **Streamline review** is a guided review the user runs on one **goal** (its steps and tasks) or one **step** (its
tasks). It walks five stages in a fixed order:

1. **Question** – who asked for each item, and is it really needed?
2. **Delete** – cut what is not needed. Anything cut can be brought back.
3. **Simplify** – make what is left smaller and clearer.
4. **Speed up** – shorten the time from start to done.
5. **Automate** – let the app create, remind or hand off what still repeats.

The order follows a five-step method popularised by Elon Musk for engineering and manufacturing. The name is never
shown in the app (D-27-11). All wording, screens and rules are original to VMS.

The feature was built in three releases:

| Release | What it added | Built and pushed |
| --- | --- | --- |
| V27 | The review, the five stages, cycle time, repeating tasks, rule-based suggestions, coach view, dashboard card, Excel sheet, AI suggestions per stage | 24 Nov 2026 (`65ddf6a`) |
| V30 | A stronger AI: AI picks what to streamline, auto-suggest, apply many at once, AI drafts stage 1 answers, Simplify edits the title, summary advice, ask the AI on the review page | 24 Nov 2026 (`2c5c729`) |
| V32 | Saved suggestions, a separate Streamline model, server batch apply with undo, draft all stages in one request, real reminders, the "cycle time doubled" candidate, weekly nudge, dismissals saved on the server | 25 Nov 2026 (`b116c46`) |

Since then, V33 moved the endpoints to `/api/v1` (old paths still forwarded), V37 placed Streamline in the
**Review** sidebar group, and V41 reused the task status history for the task activity tab. No Streamline behaviour
changed after V32.

---

## 1. Scope

### 1.1 In scope

- A review anchored to a goal or a step.
- The five ordered stages, their decisions and the summary.
- Task start time, status history and cycle time.
- Repeating tasks (daily, weekly, monthly) and Streamline reminders.
- Suggestions of what to streamline: rule-based and AI-based.
- AI help inside the review, under the AI consent and limits.
- Coach read-only view, dashboard card, nudges, Today page lines, reminder email lines, Excel export.

### 1.2 Out of scope

- Reviews on a dream or a vision area (D-27-2). Dreams keep the monthly "revise up, pause or remove" question.
- Running automations outside VMS. "Delegate or automate outside VMS" is recorded only (D-27-8).
- Custom repeat schedules ("every second Tuesday") and "repeat after completion".
- Phone or push notifications (Q-32-6).
- Linking habits to automation candidates (a known gap, §12).

---

## 2. Decisions in force

| ID | Decision | Source |
| --- | --- | --- |
| D-27-1 | One guided flow, not five separate features. The order is the point of the method | BRD 27 |
| D-27-2 | A review is anchored to a **goal** or a **single step**, never a dream or vision area | BRD 27, Q-27-1 |
| D-27-3 | **Hard lock** on stage order. A stage can be skipped only as **Not needed**, with a written reason. Stage 1 supports bulk marking | BRD 27, Q-27-2 |
| D-27-4 | "Delete" archives at once (BR-12). Each delete shows an undo message; stage 2 lists deleted items with **Restore**. Restoring within 90 days counts as **added back** | BRD 27, Q-27-3 |
| D-27-5 | "Add back at least 10%" is a **hint, not a rule**. Added back is shown as a **count**, never a percentage | BRD 27, Q-27-7 |
| D-27-6 | Each item in scope gets a **requirement source** and **owner** (who asked for it). "Not sure" is allowed and is questioned first | BRD 27 |
| D-27-7 | Cycle time runs from the first move to **In progress** (`startedAt`) to **Completed**. Tasks without a start time are left out, never guessed | BRD 27 |
| D-27-8 | Automate means: **Repeat** (VMS creates the next task), **Remind**, **Delegate or automate outside VMS**, or **Leave manual** | BRD 27, Q-27-4 |
| D-27-9 | AI suggestions are **required** (Must). They need AI consent and respect the daily limit and monthly cap. When AI cannot run, the review works fully and says why | BRD 27, Q-27-6 |
| D-27-10 | Coaches see a participant's reviews **read-only**. Admins and user managers never see them | BRD 27 |
| D-27-11 | No Elon Musk name in the interface. Credit stays in the BRD and the user guide | BRD 27, Q-27-5 |
| D-30-1 | Every AI answer is a **suggestion**. Applying one goes through the normal review actions and rules | BRD 30 |
| D-30-3 | The AI sees codes, titles, statuses, estimates, cycle times and the source **type**, never names of people | BRD 30 |
| D-30-4 | **AI picks** ranks up to 5 open goals or steps without an open review, each with a reason. Rule cards are ranked too | BRD 30 |
| D-30-5 | **Auto-suggest** loads suggestions when the current stage opens. Since V32 a matching saved set is shown first (D-32-1) | BRD 30, updated by D-32-1 |
| D-30-6 | **Apply selected / Apply all** run in order and stop at the first failure. Question cards are never ticked | BRD 30 |
| D-30-7 | AI **drafts stage 1 answers** (source, owner as a role, why, verdict), editable before applying | BRD 30 |
| D-30-8 | A **Simplify** card changes the item's title (and description when given), not only a note | BRD 30 |
| D-30-9 | **AI advice** on a completed review: 2 to 4 points, advice only | BRD 30 |
| D-30-10 | The review page joins the page assistant as page `STREAMLINE`, chat only. Admins and cohorts can switch it off | BRD 30 |
| D-32-1 | **Saved suggestions** per review and stage, checked with a fingerprint. Replaces BR-30-7 for stage suggestions only | BRD 32 |
| D-32-2 | Saved sets hold only what the AI may see, are user-scoped, never shown to coaches, and are deleted when the review is completed or abandoned, and with the account | BRD 32, build note |
| D-32-3 | A separate **Streamline suggestions model** for SUGGEST, PICK and DRAFT_ALL. Advice and chat keep the existing model rule | BRD 32 |
| D-32-4 | Apply selected / Apply all are one **server batch**, recording the state before each change | BRD 32 |
| D-32-5 | **Undo a batch** in reverse order, while the stage is current and within 24 hours. Items changed since are skipped and listed | BRD 32 |
| D-32-6 | Apply all does not ask for confirmation; undo is the safety net (answers Q-30-3) | BRD 32 |
| D-32-7 | **Draft all stages** in one AI request. The stage lock stays: later stages show a read-only preview | BRD 32 |
| D-32-8 | Draft all counts as one request and needs at least **US$0.50** left in the monthly cap | BRD 32, build note |
| D-32-9 | **REMIND really reminds**: a cadence and day; due items show on the Today page and in the reminder email | BRD 32 |
| D-32-10 | The **cycle time doubled** candidate is built (answers Q-30-2) | BRD 32 |
| D-32-11 | **Weekly nudge**: at most one a week, the same goal or step at most once in 30 days, rules only, never AI | BRD 32 |
| D-32-12 | **Dismissals** are saved on the server for 90 days per rule | BRD 32 |
| D-32-13 | A coach sees no V30 or V32 controls on a read-only review | BRD 30, BRD 32 |

---

## 3. Where a review starts

| Entry point | Behaviour |
| --- | --- |
| Sidebar | **Streamline** in the Review group (V37), opens `/streamline` |
| Goals page, Steps page | A **Streamline** action on each row, and a chip for the last completed review ("Streamlined 12 Nov: −5 steps") |
| Vision Map | Streamline in the goal and step menus |
| Streamline page, rule cards | Candidates found by rules (§8.1), ranked, each with **Start review** and **Dismiss** |
| Streamline page, AI picks | **Ask AI which to streamline**: up to 5 goals or steps with reasons (D-30-4) |
| Dashboard | The Streamline card, with "This week's suggestion" (the nudge) |
| Reminder email | The weekly nudge line, with a link that starts the review |
| Monthly review | The question "Which goal or step should you streamline this month?" with a link |

Only one open review may exist per goal or step.

---

## 4. The review flow

One page per review (`/streamline/:id`) with a five-stage stepper. Each stage shows what to do, the items in scope,
the decisions made, and **Done** or **Not needed (give a reason)**. The user can leave and come back.

| Stage | The user does | Recorded |
| --- | --- | --- |
| 1. Question | For each step and task: requirement source, owner, why needed (one line), verdict **Needed / Not sure / Not needed**. Bulk marking sets these for many items at once | Source, owner, reason, verdict |
| 2. Delete | Not needed and Not sure items are listed first. Per item: **Delete** (archive), **Keep** (reason required if the verdict was Not needed) or **Merge into** another item | Decision, merge target, counts |
| 3. Simplify | Merge, reduce scope (title, description), change owner, lower the estimate, mark a complex step simple. Before and after counts update live | Changes; steps, tasks and hours before and after |
| 4. Speed up | Median cycle time, slowest tasks, time spent Waiting and Blocked. Choose levers per item and set a target cycle time | Baseline, levers, target |
| 5. Automate | Candidates that repeat. Per item: **Repeat**, **Remind** (with how often), **Delegate or automate outside VMS** (optional partner link) or **Leave manual** | Decision; repeat rules; reminder schedule |

When stage 5 is done the review is **Completed** and the summary shows. **Abandon** keeps every change already made
and records the stage it stopped at.

### 4.1 Speed-up levers (stage 4)

More than one may be chosen per item:

- **Remove a wait:** ask the partner for a date; follow up sooner (opens Communication Builder).
- **Unblock first:** the blocked task's obstacle becomes the next action.
- **Do in parallel:** independent tasks get the same start date.
- **Batch:** group similar small tasks into one sitting.
- **Shorten the loop:** get feedback earlier.
- **Set a closer date:** bring the due date forward.

### 4.2 Summary

- **Cut:** deleted, kept, merged. **Added back:** restored within 90 days, as a count ("1 of 3 brought back").
- **Simpler:** steps, tasks and estimated hours, before → after.
- **Faster:** baseline median cycle time → target → actual as tasks finish.
- **Automated:** repeat rules, reminders, delegated items.
- **Hint** when items were cut but none came back: "You brought nothing back. You may be able to cut more next time."
- **Get AI advice** (completed reviews only): 2 to 4 points, each tied to an item code when it is about one item.

### 4.3 Coaching prompts (original wording)

| Stage | Prompt |
| --- | --- |
| 1 | "Who asked for this? If the answer is 'I'm not sure', start here." · "Would anyone notice if this step disappeared?" |
| 2 | "Cut first, decide later. You can bring anything back." · "If it's 'nice to have', it can go." |
| 3 | "Can two of these become one?" · "Does this need a hand-off, or can one person finish it?" |
| 4 | "Where does work sit and wait?" · "What would make this finish a week sooner?" |
| 5 | "You do this every week. Should the app create it for you?" · "Is this worth your time, or someone else's?" |

---

## 5. AI help inside the review

All AI features need the user's AI consent and count toward the daily limit and the monthly cap. They **suggest
only**. Nothing changes until the user applies a card. The AI never sees names of people. Without AI, every panel says
why suggestions are missing and the review still works.

| Feature | Behaviour | AI feature code |
| --- | --- | --- |
| Stage suggestions | Up to 8 cards per stage. Stage 1: QUESTION, VERDICT, ANSWER. Stage 2: DELETE, MERGE, KEEP. Stage 3: SIMPLIFY, MERGE. Stage 4: LEVER. Stage 5: REPEAT, DELEGATE, REMIND | `STREAMLINE_SUGGEST` |
| Saved suggestions | The last cards for each stage are stored. Reopening the stage shows them at once with "Suggested on <date>", and no new request. **Suggest again** always asks fresh. Saved cards still apply when AI is off | – (no AI call) |
| Auto-suggest | When no saved set matches, opening the current stage asks by itself | `STREAMLINE_SUGGEST` |
| Apply selected / Apply all | Tick boxes on applicable cards; one server batch; stops at the first failure; **Undo** for 24 hours while the stage is current; **Recent changes** list per stage | – |
| Draft all stages | One request drafts the current and every later stage. Later stages are a read-only preview until reached. Drafts about items cut earlier drop out; others show "Drafted before you finished the earlier stages". Not offered on stage 5 | `STREAMLINE_DRAFT_ALL` |
| AI picks | On the Streamline page, up to 5 goals or steps to streamline, with reasons | `STREAMLINE_PICK` |
| Summary advice | 2 to 4 points on a completed review | `STREAMLINE_ADVICE` |
| Ask the AI | Page assistant on the review page (page `STREAMLINE`), chat only, with quick questions such as "What should I cut first?" | Page assistant |

**Model choice.** AI settings has **Model for Streamline suggestions**. When set, it is used for SUGGEST, PICK and
DRAFT_ALL. When empty, those use the plan building model if set, else the main model. Advice and chat are unchanged.

---

## 6. Automation

### 6.1 Repeating tasks

- A rule copies a task (title, owner, priority, estimate; status Not started) on a cadence: **daily**, **weekly** on a
  weekday, or **monthly** on a day.
- The job runs every hour (at minute 7, configurable with `app.repeat-tasks.cron`). It creates the next task only once
  the current one is due, never in the past, and never two for the same date.
- Archiving the parent step stops the rule. Rules are deactivated, never deleted.
- The Streamline page lists repeating tasks with how often and the next date.

### 6.2 Reminders (REMIND)

- Choosing **Remind me** asks how often and which day. Without a choice (for example from Apply all), it defaults to
  **weekly on Monday**. The item card shows "Reminds you every Monday".
- On a due day, the item shows in the **Reminders** card on the Today page (always), and as a line in the daily
  reminder email (only when the user's reminders are on). At most once a day per item.
- A reminder stops when the item is completed or archived, or when the user changes its choice. If reminders are off,
  the stage 5 card says "Turn on reminders in Settings for this to reach you".

### 6.3 Weekly nudge

- On the day the weekly review is due (no weekly review in the last 7 days), the Dashboard and the reminder email show
  at most **one** nudge for the highest-ranked rule candidate, with **Start review** and **Not now**.
- The same goal or step is nudged at most once in 30 days. Rules only, never AI.
- Account settings has the **Weekly Streamline suggestion** switch, on by default.
- The Dashboard is cached for up to 10 minutes, so the nudge card can lag by that long.

---

## 7. Measuring speed: cycle time

| Measure | Rule |
| --- | --- |
| Task start | `task_items.started_at`, set the first time the status becomes In progress, never cleared |
| Status history | Every status change (edit, status change, kanban drag, bulk update) writes a row to `task_status_changes` |
| Task cycle time | `completed_at − started_at`, in days to one decimal place |
| Waiting and blocked time | The sum of time spent in those statuses, from the history |
| Step or goal cycle time | Median of its tasks completed in the last 90 days, shown only with at least 3; otherwise "Not enough finished tasks yet" |
| Older tasks | Tasks completed before V27 have no start time and are left out |

The status history is also shown on the task record's activity tab (V41).

---

## 8. Suggesting what to streamline

### 8.1 Rule candidates

| Rule code | Condition | Ranking weight |
| --- | --- | --- |
| Many open steps | A goal with more than 7 open steps | By open steps |
| Overdue | More than 30% of a goal's tasks overdue | Overdue × 10 |
| Many open tasks | A step with more than 10 open tasks | By open tasks |
| `REPEATED_WORK` | A task with the same title completed by hand at least 4 times in 60 days | Count × 5 |
| `CYCLE_TIME_DOUBLED` | A step with at least 3 tasks done in the last 90 days and 3 in the 90 days before, all with a start time, whose recent median is at least twice the earlier one | Ratio × 30 |

Goals and steps that already have an open review are left out.

### 8.2 Dismissals

- **Dismiss** (or **Not now** on a nudge) is saved on the server, so it holds on every device.
- It lasts 90 days for **that rule**. The candidate comes back sooner only if it meets a different rule. An AI pick
  dismissal is saved with the rule `AI_PICK`.
- Dismissals kept in the browser before V32 moved to the server the first time the page loaded.

---

## 9. Business rules

| ID | Rule |
| --- | --- |
| BR-27-1 | A review belongs to one user and covers only that user's records |
| BR-27-2 | Exactly one anchor (goal or step). One open review per anchor |
| BR-27-3 | Stages complete in order. Not needed requires a reason of at least 10 characters |
| BR-27-4 | Stage 1 is done when every item has a verdict and a source. An owner is required unless the source is NOT_SURE |
| BR-27-5 | Delete archives. Deleting a step archives its tasks; restoring the step restores the tasks archived with it |
| BR-27-6 | Merge moves the source's open tasks (step) or notes and hours (task) into the target, then archives the source. The target must be in scope and not deleted |
| BR-27-7 | Keeping an item marked Not needed requires a keep reason |
| BR-27-8 | A review may not leave a goal or step with zero open items unless the user confirms it is finished or no longer needed |
| BR-27-9 | Speed-up figures use only tasks with both a start and a completed time |
| BR-27-10 | A repeat rule needs a cadence and an active parent step. The job never creates a task in the past or two for the same date |
| BR-27-11 | AI suggestions need the user's approval before anything changes |
| BR-27-12 | Abandoning keeps every change already applied and records the stage it stopped at |
| BR-30-1 | Another user's review answers 404 before AI is checked |
| BR-30-2 | AI picks keep only the user's own open goals and steps without an open review; at most 5 |
| BR-30-3 | ANSWER drafts keep only valid sources and verdicts; owner ≤ 120 characters, why ≤ 300. A draft with no owner gets "Me" only when the source is SELF, otherwise it is dropped |
| BR-30-4 | SIMPLIFY keeps a new title only when it is not blank, ≤ 220 characters and different from the current title |
| BR-30-5 | Advice only for a completed review; at most 4 points, ≤ 300 characters each; unknown item codes are removed |
| BR-30-7 | AI picks, advice and chat answers are never stored. **Stage suggestions are stored since V32** (D-32-1) |
| BR-32-1 | Another user's review, batch or dismissal answers 404 before AI is checked |
| BR-32-2 | A saved set is shown only when its fingerprint matches. The fingerprint covers the stage and the ids and kinds of all the review's items |
| BR-32-3 | Each saved card is checked again when read back. A card whose item is gone, or whose change is already made, is left out |
| BR-32-4 | A batch holds at most 50 actions, all for the current stage. Question cards are never in a batch |
| BR-32-5 | Undo works only on the user's own batch, once, while its stage is current and within 24 hours |
| BR-32-6 | Undo skips any item changed after the batch ended, and lists it. Undoing a restore does not count as added back |
| BR-32-7 | Draft all never changes the stage order or completes a stage |
| BR-32-8 | A REMIND email line is sent only when reminders are on, at most once a day per item, never for a completed or archived item |
| BR-32-9 | The cycle-time-doubled rule uses only tasks with a start and a completed time |
| BR-32-10 | At most one nudge a week per user, and one every 30 days per goal or step |
| BR-32-11 | A dismissal hides a candidate for 90 days, or until it meets a different rule |

---

## 10. Data model

| Table or column | Purpose | Migration |
| --- | --- | --- |
| `streamline_reviews` | The review: anchor (goal or step), status (OPEN, COMPLETED, ABANDONED), current stage, state and reason per stage, baseline and result counts and hours, baseline and target cycle days | V94 |
| `streamline_items` | One row per step or task in scope: source, owner, partner, why, verdict, decision, merge target, keep reason, simplify note, levers, automation, archived and restored times | V94 |
| `task_status_changes` | Status history per task | V94 |
| `task_repeat_rules` | Repeating task rules | V94 |
| `task_items.started_at` | First move to In progress | V94 |
| `streamline_suggestion_sets` | Saved cards per review and stage, with fingerprint, source (STAGE or DRAFT_ALL), model and `drafted_at_stage` | V99, V101 |
| `ai_settings.streamline_model` | The Streamline suggestions model | V99 |
| `streamline_apply_batches`, `streamline_apply_batch_entries` | Batches and the state before each change, for undo | V100 |
| `streamline_items.remind_cadence`, `remind_day` | REMIND schedule | V102 |
| `streamline_nudges` | Sent nudges, for the 30-day limit | V102 |
| `streamline_candidate_dismissals` | Dismissed candidates | V102 |
| `app_users.streamline_nudges_enabled` | Nudge switch, default on | V102 |

All Streamline data is deleted with the account. Nothing is permanently deleted from the plan: delete means archive.

---

## 11. API

All endpoints are under `/api/v1` (BRD 33). The old `/api/...` paths are still forwarded.

| Endpoint | Purpose |
| --- | --- |
| `POST /streamline-reviews` | Start a review |
| `GET /streamline-reviews` | List reviews |
| `GET /streamline-reviews/candidates` | Ranked rule candidates, without dismissed ones |
| `POST`, `GET /streamline-reviews/candidate-dismissals` | Save or list dismissals |
| `GET /streamline-reviews/{id}`, `GET /{id}/summary` | Review and summary |
| `PUT /{id}/items/{itemId}`, `PUT /{id}/items/bulk` | Record decisions (bulk for stage 1), including the REMIND schedule |
| `POST /{id}/items/{itemId}/delete`, `/restore`, `/merge` | Stage 2 actions |
| `PUT /{id}/items/{itemId}/simplify` | Stage 3 |
| `POST /{id}/items/{itemId}/repeat` | Stage 5 repeat rule |
| `PUT /{id}/target` | Stage 4 target cycle time |
| `POST /{id}/stages/{stage}/complete`, `/not-needed` | Finish or skip a stage |
| `POST /{id}/abandon` | Abandon |
| `POST`, `GET /{id}/stages/{stage}/suggestions`; `POST …/suggestions/dismiss` | Ask for, read saved, or dismiss stage suggestions |
| `POST /{id}/draft-all`, `GET /{id}/drafts` | Draft all stages; read drafts and whether Draft all can run |
| `POST /{id}/apply-batch`, `POST /{id}/batches/{batchId}/undo`, `GET /{id}/batches?stage=` | Batch apply, undo, recent changes |
| `POST /streamline-reviews/ai-candidates` | AI picks |
| `POST /{id}/summary-advice` | AI advice |
| `GET`, `POST`, `PUT /{id}`, `DELETE /{id}` on `/task-repeat-rules` | Repeating tasks (DELETE deactivates) |
| `GET /tasks/{id}/history` | Task status history |
| `GET /coach/participants/{id}/streamline-reviews`, `…/{reviewId}` | Coach read-only view |
| `GET /dashboard` | Includes `streamline` (open reviews, cut and added back this quarter, cycle-time trend, `nudge`) |

---

## 12. Pages and components

| Where | What |
| --- | --- |
| `/streamline` | Reviews list, AI picks card, ranked rule cards, repeating tasks card |
| `/streamline/new` | Start a review on the chosen goal or step |
| `/streamline/:id` | Stepper, stage panels, suggestions panel, Draft all, draft preview, Recent changes, summary, Ask button |
| Goals, Steps, Vision Map | Streamline action and summary chip |
| Dashboard | Streamline card with the nudge |
| Today page | Reminders card |
| Account settings | Weekly Streamline suggestion switch |
| AI settings (admin) | Model for Streamline suggestions; Streamline in the page switches |
| Coach participant page | Read-only reviews, with no AI, draft, undo or reminder controls |
| Excel export | "Streamline" sheet (one row per item); Started and Cycle Days columns on Tasks |

---

## 13. Functional requirements

| ID | Requirement | Priority | Status |
| --- | --- | --- | --- |
| SR-FR-01 | Start a review on a goal or step; one open review per anchor | Must | Built |
| SR-FR-02 | Five ordered stages with Done / Not needed (reason) | Must | Built |
| SR-FR-03 | Stage 1 answers with bulk marking | Must | Built |
| SR-FR-04 | Stage 2 delete, keep, merge, with undo and Restore | Must | Built |
| SR-FR-05 | Stage 3 simplify with live before/after counts | Must | Built |
| SR-FR-06 | Task start time and status history on every status path | Must | Built |
| SR-FR-07 | Stage 4 cycle time, waiting and blocked time, levers, target | Must | Built |
| SR-FR-08 | Stage 5 repeat, remind, delegate, leave manual | Must | Built |
| SR-FR-09 | Repeating task rules and the job | Should | Built |
| SR-FR-10 | Summary, updated for 90 days | Must | Built |
| SR-FR-11 | List page and summary chip | Must | Built |
| SR-FR-12 | Suggestion cards and the monthly review question | Should | Built |
| SR-FR-13 | Dashboard card | Should | Built |
| SR-FR-14 | AI suggestions per stage under consent and limits | Must | Built |
| SR-FR-15 | Coach read-only view | Should | Built |
| SR-FR-16 | Excel sheet and cycle-time columns | Should | Built |
| SA-FR-01 | AI picks with Start review | Must | Built |
| SA-FR-02 | Rule candidates ranked | Should | Built |
| SA-FR-03 | Auto-suggest; Suggest again | Must | Built |
| SA-FR-04 | Apply selected / Apply all | Must | Built (server batch since V32) |
| SA-FR-05 | Stage 1 ANSWER drafts | Must | Built |
| SA-FR-06 | SIMPLIFY edits the title | Must | Built |
| SA-FR-07 | Summary advice | Must | Built |
| SA-FR-08 | Page assistant on the review page | Must | Built |
| SA-FR-09 | No AI controls for coaches | Must | Built |
| SF-FR-01 to 03 | Saved suggestions, usable without AI, deleted with the review or account | Must | Built |
| SF-FR-04 | Streamline suggestions model | Must | Built |
| SF-FR-05 to 07 | Batch apply, undo, Recent changes | Must / Should | Built |
| SF-FR-08 to 10 | Draft all stages, drop stale drafts, budget check | Must | Built |
| SF-FR-11, 12 | REMIND email line and Today page | Must / Should | Built |
| SF-FR-13 | Cycle-time-doubled candidate | Must | Built |
| SF-FR-14 | Weekly nudge with switch | Should | Built |
| SF-FR-15 | Server dismissals and the one-time move | Must | Built |
| SF-FR-16 | No V32 controls for coaches | Must | Built |

## 14. Non-functional requirements

| ID | Requirement |
| --- | --- |
| SR-NFR-01, SA/SF-NFR | User scoping on every endpoint. Another user's review answers 404 and is security-logged. Covered by the access sweep test |
| SR-NFR-02, SA-NFR-02, SF-NFR-04 | WCAG 2.2 AA in every interface style, mode and language. The stepper announces stage and lock state; tick boxes are named; undo results are announced |
| SR-NFR-03 | A review of 50 steps and 500 tasks loads in under 1.5 s on the server |
| SF-NFR-01 | A matching saved set shows within 1 second with no AI request |
| SF-NFR-03 | A batch of 50 actions and its undo each finish within 5 seconds |
| SR-NFR-04 | The repeat job is idempotent and safe to run twice |
| SA-NFR-01, SF-NFR-02 | No names of people sent to the AI or stored in saved sets, checked by tests |
| SR-NFR-05 | Khmer text for every new string; no clipping at 360px |
| SF-NFR-07 | `mvn verify` (line ≥ 94%, branch ≥ 75%) and the SonarQube gate pass |

## 15. Acceptance criteria

The full criteria are SRC-01 to SRC-10 (BRD 27), SAC-01 to SAC-09 (BRD 30) and SFC-01 to SFC-15 (BRD 32). The
UAT scripts are [UAT_V27.md](UAT_V27.md) and [UAT_V32.md](UAT_V32.md). The key end-to-end checks are:

| ID | Criterion |
| --- | --- |
| STC-01 | A full review on a goal unlocks stages only in order; Not needed needs a reason; stage 1 can mark many items at once |
| STC-02 | Deleting archives; Restore brings the item back and counts it as added back; nothing is permanently deleted |
| STC-03 | The summary shows steps, tasks and hours before → after, and cut / added back as counts |
| STC-04 | Cycle time appears only for tasks started after V94 |
| STC-05 | Saved suggestions reopen at once on another device with no AI request |
| STC-06 | Apply all then Undo restores every item not changed since |
| STC-07 | Draft all from stage 1 is one AI request; later stages cannot be applied until reached |
| STC-08 | A weekly REMIND shows on Monday's Today page and email, and stops when the item is completed |
| STC-09 | A coach sees a participant's review read-only with no AI or undo controls; an admin cannot see it |
| STC-10 | With AI consent off, every panel says why AI is missing and the review works fully |

---

## 16. Measuring the benefits

From BRD 32, measured 30 days before and after release, from the AI usage log and review records.

| ID | Measure | Target |
| --- | --- | --- |
| SFM-01 | Stage suggestion requests per completed review | Down at least 30% |
| SFM-02 | Streamline AI cost per completed review | Down at least 30% |
| SFM-03 | Share of cards applied through Apply selected or Apply all | Up |
| SFM-04 | Share of started reviews that reach stage 5 | Up at least 10 points |
| SFM-05 | Reviews started from a nudge or the cycle-time-doubled candidate | Counted |
| SFM-06 | Batches undone, as a share of all batches | Watched; above 20% means the suggestions need work |

---

## 17. Known gaps and open items

| ID | Item | Proposed next step |
| --- | --- | --- |
| G-01 | Habits are not linked to automation candidates (BRD 27 §2.2 named "linked habits") | Decide whether to add habits as a stage 5 candidate source |
| G-02 | `UAT_V27.md` and `UAT_V32.md` are written but have no recorded results. There is no `UAT_V30.md`, so SAC-01 to SAC-09 have no UAT script | Write one Streamline UAT script covering SRC, SAC and SFC, then run it |
| G-03 | The Khmer review files `km-review-v27.csv`, `km-review-v30.csv` and `km-review-v32.csv` named in the source BRDs are not in the repository | Regenerate them from `km.ts` and send them for Khmer review |
| G-04 | The Dashboard nudge can lag up to 10 minutes because of caching | Accept, or clear the cache when a weekly review is saved |
| Q-32-1 | Should the Streamline suggestions model default to Haiku? | Not yet: compare on 20 real reviews in UAT; switch only if accepted cards fall by less than 10% |
| Q-32-2 | Is 24 hours the right undo window? | Proposed yes |
| Q-32-3 | Nudges on by default? | Built as on by default |
| Q-32-4 | Draft all from any stage? | Built: from any stage except 5 |
| Q-32-5 | 90 days for a dismissal? | Built as 90 days |
| Q-32-6 | Phone notifications for REMIND? | Not now; VMS has no push notifications |

Q-32-2 to Q-32-5 are built as proposed but still need the product owner's formal answer.

---

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
