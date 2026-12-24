# Business Requirements Document

> **Document note:** BRD **V90.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V89.0.0. Everything in those documents stays in force unless a requirement below changes it. It improves
> how the **Assistant** (V83, V84: the in-app chat that uses the MCP tools) and the **Claude connector** (V72 to V74:
> the same tools used from claude.ai or Claude Desktop) carry out **many changes at once**: vision areas, dreams,
> goals, steps, tasks and the other records. Today such a batch often ends part-done, with no clear list of what failed
> and no safe way to try again. V90 runs a batch as a **background job**, with **independent items in parallel**,
> **automatic retries for temporary errors only**, a **live progress card**, **Retry failed**, and **one Undo** for
> the whole batch. It does not remove a feature, a rule, a field or any data, and it keeps the V83 rule that nothing
> changes before the person approves it.
>
> **Source:** the product owner's request of 23 Dec 2026: "improve the Assist Bot so it can work in parallel and
> asynchronously with MCP. When running Visions, Dreams, Goals, Steps, Tasks or other items in batch, some fail
> because the assistant does not retry failed items or run them in parallel; I think it should loop to retry until
> success. Advise on other root causes and improvements."
>
> **Checked against** `main` at `c2f51c3d` **by reading the code**. The failures were not replayed against the live
> Claude API for this document; phase 1 does that with the V84 test set (AC-90-01). Files read:
> - `service/ai/assistant/AssistantToolLoop.java` (533 lines), `AssistantApprovalService.java` (221),
>   `AssistantToolRunner.java` (172), `AssistantToolCatalog.java` (234)
> - `service/ai/ClaudeClient.java` (313), `ClaudeToolSession.java` (182)
> - `service/connector/mcp/McpServer.java` (344), `McpTimelineTools.java` (746: `preview_plan_changes`,
>   `apply_plan_changes`), `McpCatalog*Kinds.java` (which records can be added in bulk), `ConnectorUndoService.java`
> - `service/support/RequestRateLimiter.java`, `web/StreamingResponder.java`, `config/AsyncConfig.java`,
>   `service/reminder/ReminderClaims.java` (the V87 claim pattern), `application.yml`
> - Latest migration: `V173__reminder_counts.sql`
>
> **Document ID:** BRD_VisionMappingManagementSystem_v90.0.0 · **Status:** Decided; D-90-1 to D-90-7 answered A
> (recommended options), built and tested with a stand-in for Claude; UAT, a run with the real Claude and the Khmer review are open · **Date:** 23 Dec 2026

---

## 1. Executive Summary

The product owner is right that there is no retry and no parallel work. Reading the code shows these are only part
of the story. Most failed batches today are caused by **limits and gaps in how a batch is planned and approved**,
before any retry could help:

| # | Root cause (where) | What the person sees |
|---|---|---|
| RC-1 | At most **8 tool calls** for one message (`MAX_CALLS = 8`); then the loop stops | "I stopped after 8 lookups." Items after the 8th never run |
| RC-2 | At most **3 single changes** for one message (`MAX_DIRECT_CHANGES = 3`); the 4th and later are refused with "use a preview". When the same reply also has change cards, the loop pauses **without sending those refusals back to Claude** | Asked for 6 tasks, gets 3 cards; the other 3 are **silently dropped** |
| RC-3 | At most **2 approval pauses** for one message (`MAX_PAUSES = 2`) | Later changes are refused |
| RC-4 | The batch path (`preview_plan_changes`) can add only dreams, goals, steps, tasks and six "bulk" kinds. **Vision areas, obstacles, helpers, partners, messages and reviews cannot be added in a batch at all** | "Add these 5 vision areas" can never fully work: at most 3 per message, each approved on its own |
| RC-5 | `apply_plan_changes` is **all or nothing**. One refused row, or one item edited since the preview, gives "Nothing was saved". Previews expire after 30 minutes; at most 10 can be open | One bad row out of 40 loses all 40; the person must preview and approve again |
| RC-6 | One assistant step may write at most **4,096 tokens** (`MAX_TOKENS`). A big preview is one long tool call | Past roughly 40 to 50 rows the step is cut off; no tool runs and the reply just stops |
| RC-7 | The whole batch runs **inside one web request**: up to 8 Claude calls of up to 60 s each, under a **120 s** request timeout | Long batches lose the stream part-way ("error" event); nothing says what was done |
| RC-8 | **No retry for temporary errors.** A database timeout, a lock, a full connection pool, or an overloaded Claude API mid-stream is answered like a final refusal ("Something went wrong…"). Approve all stops at the first failure | A one-second hiccup fails an item for good |
| RC-9 | **Strictly one at a time.** When Claude asks for several lookups at once, the app runs them one after another | Slow replies on big plans, which feeds RC-7 |
| RC-10 | **Connector (claude.ai):** 60 calls a minute and 2,000 a day per person; a refusal comes back as plain text with no "try again after"; adds have **no request id**, so a client that retries after a timeout can add the same task twice | Big batches from claude.ai stop at the limit; retries make duplicates |

**On "retry until success":** retrying for ever would make things worse. Many failures are permanent: a broken rule,
a missing permission, a missing parent, a wrong code. These never succeed, so an endless loop would spend the $20 a
month AI budget (V9), hit the rate limits, and, without request ids, **add duplicates**. V90 instead:

1. **Plans the whole batch first.** The assistant gathers every change of one message into **one batch table**, at
   any size up to 200 rows and of any kind, including vision areas (RC-1 to RC-4, RC-6).
2. **Asks once.** The person approves the table (rows can be unticked). Nothing changes before that (V83 rule kept).
3. **Runs it in the background**, so it survives a closed tab, a lost connection or a redeploy (RC-7).
4. **Saves item by item.** Each item has its own transaction, so one failure never undoes the rest (RC-5).
   Independent items run **in parallel**, up to 3 at once; a child waits for its new parent (RC-9).
5. **Retries only temporary errors**, up to 5 times with growing waits. Permanent errors stop at once with a reason
   in plain words (RC-8).
6. **Never makes a duplicate.** Every item carries a request id, so a retry finds the first result instead of adding
   again (RC-10).
7. **Shows progress live**: "Adding 24 tasks: 18 done, 1 failed, 5 waiting". At the end come **Retry failed**,
   **Fix with the assistant** and **Undo all** (7 days).
8. **Gives the Claude connector the same batches**: start a batch, read its status, retry its failures, with request
   ids and "try again after" on every temporary error.

## 2. Project Background

### Current state (read in the code at `c2f51c3d`)

| Area | What it does today |
|---|---|
| Assistant loop (`AssistantToolLoop.run`) | Streams one Claude step at a time. For each tool Claude asks for: a lookup runs at once (one after another); a change becomes a card and the loop **stops** for approval. Limits: 8 calls, 3 single changes, 2 pauses per message. Runs on the request's thread. |
| Approvals (`AssistantApprovalService`) | **Approve** runs one change; **Approve all** runs two or three single cards of one reply in order and stops at the first failure; when every card is answered, Claude gets "Approved: … / Not done: …" lines and goes on (one more Claude request). |
| Tool runner (`AssistantToolRunner.run`) | Runs one MCP tool as the person. Rule and input errors become the tool's message; any other error becomes "Something went wrong in Vision Mapping. Try again in a moment." There is no retry and no error type. |
| Batch path (`preview_plan_changes` / `apply_plan_changes`) | Up to 200 rows: edits of dreams, goals, steps and tasks; adds under a dream, goal or step, or a vision area for dreams; new parents can be named (`new:<ref>`); bulk kinds: milestone, habit, goal synergy link, inner blocker, follow-up and one growth kind. The preview is a dry run. Apply checks that nothing changed since, then saves **all in one transaction** or nothing. One change-log batch means one Undo. |
| Claude client | Steps of at most 4,096 output tokens; 60 s timeout; 2 automatic retries before a stream starts; a lost stream ends the message (`AiUnavailableException`). |
| Web request | Server-sent events; Spring's async request timeout is 120 s (`application.yml`). |
| Connector (`McpServer`) | One tool per JSON-RPC call; limits of 60 calls a minute and 2,000 a day per person; errors come back as `isError` text. |
| Server size (`AsyncConfig`, `application.yml`) | One Render instance of 512 MB with half a CPU; **5 database connections**; one background pool (mail, 1 to 2 threads). V87 claims work with database row locks, so two servers never send twice. |

### Strengths (keep)

- Nothing changes before the person approves (V83); every change is logged as "VMS assistant" and can be undone for
  7 days.
- The preview's dry run, same-title skip and `new:<ref>` parents are a good base for batches.
- Permissions per box (`plan.write`, `plan.archive`), page rules (V84) and rule 13 scoping on every tool.
- The V84 test set (`AssistantEvalService`) can measure the assistant before and after.

### Problems addressed

RC-1 to RC-10 in section 1. Two more found on the way:

| ID | Problem | Effect |
|---|---|---|
| RC-11 | After approvals, the reply to the person is one more Claude request, and it counts against the daily message limit; a batch with two pauses costs three requests | Big plans reach the daily limit sooner |
| RC-12 | The small server (half a CPU, 5 connections) cannot take unbounded parallel work | "Run everything in parallel" would make failures worse; parallel work must be bounded |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-90-1 | Batches finish | In the V90 test set (FR-90-40), at least **98%** of approved items are saved, from 99% of items that are valid; today's rate is measured in phase 1 |
| BO-90-2 | Nothing silently dropped | 0 items asked for that appear neither as saved, failed (with a reason) nor unticked |
| BO-90-3 | No duplicates | 0 duplicate records after forced retries (test with injected timeouts) |
| BO-90-4 | One approval per batch | A plan of 1 dream, 4 goals, 12 steps and 30 tasks needs **one** approval, not 47 |
| BO-90-5 | Faster | A 50-task batch is saved in under 30 s on the production server size; lookups for one step run in parallel |
| BO-90-6 | Survives interruptions | A batch keeps going and finishes after a closed tab, a lost connection or a server restart |
| BO-90-7 | Kind to the budget | A batch uses no Claude request per item; at most one short summary request at the end |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The in-app Assistant (chat, page and review modes of V84) when it makes changes.
- A shared **plan batch** service, used by the Assistant and by the connector's batch tools.
- Batch support for every kind the tools can add or change: vision areas, dreams, goals, steps, tasks, obstacles,
  helpers, partners, messages, reviews and the catalogue kinds marked bulk; archive and restore in a batch need the
  archive box (as today).
- Retries, parallel lookups, a progress card, Retry failed, Undo all, an admin count of batch runs.
- The connector: batch tools, request ids, error kinds and "try again after".

**Out of scope**

- Changes without approval (the V83 rule stays).
- Batches that run on a schedule or repeat on their own.
- Other AI features (plan builder, Get help assistant, weekly review draft) except that they may reuse the retry
  rules of the Claude client (FR-90-31).
- Moving off Render or making the server bigger (open question 1).

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-90-1 | Migration `V179__plan_batches.sql` (V174 at first; V175 to V178 went to V91, V93 and V92): `plan_batches`, `plan_batch_items` |
| DL-90-2 | `service/batch/PlanBatchService` (plan, approve, cancel, retry), `PlanBatchWorker` (claims and runs items), `PlanBatchErrors` (error kinds) |
| DL-90-3 | Assistant loop changes: gather changes into one batch card, parallel lookups, refusals never dropped, longer steps |
| DL-90-4 | Chat batch card and progress card (frontend), with live updates |
| DL-90-5 | Connector tools `start_plan_batch`, `get_plan_batch`, `retry_plan_batch`, `cancel_plan_batch`; `request_id` on every add and change tool |
| DL-90-6 | V90 test set and a fault-injection test; admin counts; docs (API, CHANGELOG, User Guide), `docs/km-review-v90.csv`, `docs/UAT_V90.md`, threat model update |

## 5. Assumptions & Constraints

### Assumptions

- Most batch requests are "add these N things" or "build this plan under this dream"; edits and moves in bulk are
  less common.
- A person rarely runs more than one batch at a time.
- Temporary errors (timeouts, locks, overloaded API) clear within a minute in nearly all cases.

### Constraints

- The stack does not change (CLAUDE.md): Spring Boot, PostgreSQL, Flyway, React. **No new library and no new
  service**: the queue is a database table claimed with row locks (`FOR UPDATE SKIP LOCKED`), like V87's reminders.
  No message broker, no Redis.
- Server size: 512 MB, half a CPU, 5 database connections. At most **3 items run at once across the whole server**
  (D-90-5), leaving connections for web requests. The number is a setting.
- Every item runs **as the person**, with the boxes they have ticked **when the item runs** (a box turned off mid-way
  stops the rest; FR-90-18). Rule 13: no batch can touch another person's data.
- Soft delete only; Undo all uses the existing change log (`ConnectorUndoService`).
- Files under 800 lines (`AssistantToolLoop` is 533 and must not grow much: the batch logic lives in its own package);
  new-code coverage at least 80%; Sonar new-code gate.
- Shared files: `km.ts` one `// V90 ...` block at the end; `docs/API.md` and CHANGELOG one section each.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-90-1 | How does the person approve a batch? | **A.** One table for all the changes of a message, any size up to 200 rows, any kind; rows can be unticked; archive rows are marked. **B.** Keep one card per change, raise the limits. | **A**: one decision instead of dozens; it keeps the V83 rule | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-90-2 | One item fails: what about the others? | **A.** Save every item that can be saved; list the failed ones with reasons; **Retry failed** and **Undo all**. **B.** Keep all or nothing. | **A**: one bad row no longer loses 40 good ones; Undo all still puts everything back | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-90-3 | How are failures retried? | **A.** Automatically, only for temporary errors, up to 5 tries over about a minute (waits of 2, 4, 8, 16 and 32 s, a little random); then the item waits for **Retry failed**. Permanent errors are never retried. **B.** Retry every failure until it succeeds. **C.** No automatic retry. | **A**. **B** loops for ever on errors that cannot succeed, costs money and makes duplicates; **C** fails on one-second hiccups | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-90-4 | Where does a batch run? | **A.** In the background on the server, saved in the database, so it survives a closed tab or a restart; the chat shows live progress. **B.** In the chat's web request, as today, with longer timeouts. | **A**: the only way past the 120 s request limit and lost connections | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-90-5 | How much runs in parallel? | **A.** Lookups: up to 4 at once per message. Items: up to 3 at once across the server, 1 batch at a time per person; items under the same parent run in order. **B.** Up to 10 at once. **C.** One at a time, as today. | **A**: fits 5 database connections and half a CPU; **B** would exhaust the connections and cause the failures we are fixing | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-90-6 | Do the per-message limits change? | **A.** 8 **lookups** per message (from 8 calls); changes no longer count, as they go into the batch; one batch card per message; steps may write up to 16,000 tokens. **B.** Keep 8 calls, 3 changes, 2 pauses. | **A** | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-90-7 | The Claude connector (claude.ai)? | **A.** Same batches: `start_plan_batch` (the person approves in Claude, as for any change), `get_plan_batch`, `retry_plan_batch`, `cancel_plan_batch`; a `request_id` on every add and change; a batch counts as one call against the 60-a-minute limit. Where Claude supports MCP's newer "tasks" for long tool calls, offer it as well (checked in phase 1). **B.** Assistant only for now. | **A**: the product owner named MCP; the work is shared | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |

## 6. Functional Requirements

### 6.1 WP1 Plan the batch first (Assistant)

| ID | Requirement |
|---|---|
| FR-90-01 | All change tools Claude asks for in one message, of any kind, are **gathered into one batch** (D-90-1 A) instead of one card each. `preview_plan_changes` rows join the same batch. Up to 200 rows; more gives "At most 200 changes at once. I can do the first 200 now." and the assistant offers the rest as a next batch. |
| FR-90-02 | The batch can add vision areas, obstacles, helpers, partners, messages and reviews, as well as dreams, goals, steps and tasks (RC-4). It can also edit, move, archive and restore items. A new item can be the parent of later rows (`new:<ref>`), at any level: vision area → dream → goal → step → task. |
| FR-90-03 | The app **dry-runs** the batch before showing it, like the preview today: each row is marked "ready", "will be skipped" (same title already under the same parent) or "will be refused" with the reason. Refused rows start unticked; the assistant is told why and may offer a fixed version. |
| FR-90-04 | **No refusal is lost** (RC-2): every tool answer, including refusals, reaches Claude before the loop pauses or ends, and every requested item appears in the batch table as ready, skipped or refused. |
| FR-90-05 | A step that is cut off at the token limit while writing a tool call is not dropped silently. The app asks Claude once to continue with smaller calls; if that fails, the reply says "This was too big for one go. I have planned the first part." and shows what was planned. |
| FR-90-06 | Lookups count against the limit of 8 per message; changes do not (D-90-6 A). The "I stopped after 8 lookups" reply says what it found so far and offers to go on. |

### 6.2 WP2 Approve once

| ID | Requirement |
|---|---|
| FR-90-07 | The batch card shows: a title ("Add 1 dream, 4 goals, 12 steps and 30 tasks"); rows grouped by kind and parent as a tree; old → new values for edits; a tick box per row (and per group); counts of ready, skipped and refused rows; **Approve and run** (primary), **Not now**. |
| FR-90-08 | Unticking a parent unticks its new children. A row whose new parent is unticked cannot be ticked alone. |
| FR-90-09 | Archive and restore rows are marked and need the archive box (as today); with the box off they show the V83 "tick this box" note and stay unticked. |
| FR-90-10 | The card waits **24 hours** (from 30 minutes; open question 3). After that it says "This plan expired. Ask again to see it fresh." Before running, rows that edit an item check it has not changed since the dry run; a changed item is re-checked and run if it still passes, otherwise marked "changed since you approved" (no longer fails the whole batch, RC-5). |
| FR-90-11 | Approving a batch is one Claude-free action. The assistant's next words come once, when the batch ends (FR-90-25), so a batch costs no Claude request per item (BO-90-7, RC-11). |

### 6.3 WP3 Run in the background, in parallel

| ID | Requirement |
|---|---|
| FR-90-12 | On approval the batch is saved (`plan_batches`, `plan_batch_items`) and the web request answers at once. A worker on the server claims ready items with row locks, so two servers never run one item twice, and a restart picks up where it stopped (D-90-4 A). |
| FR-90-13 | Each item is saved in **its own transaction** as the person, with the boxes and page rules that hold **when it runs**. One failure never rolls back another item (D-90-2 A). |
| FR-90-14 | Items run in parallel **up to 3 at once across the server** (setting `BATCH_PARALLEL`, default 3), one batch at a time per person, oldest first (D-90-5 A). |
| FR-90-15 | **Order rules:** a child runs only after its new parent is saved; items under the same parent run in their table order, so their order in the plan comes out as shown; a move or a date shift of a branch runs alone. |
| FR-90-16 | A child whose new parent failed for good is marked "Skipped: its {kind} was not added" and can be retried after the parent. |
| FR-90-17 | Every item has a **request id** (batch id + row). Saving an item first looks for a change already made with that id, and returns that result instead of adding again. A retry can never make a duplicate (BO-90-3). |
| FR-90-18 | **Cancel** stops items that have not started; items already saved stay (and can be undone). If the person turns off a box mid-way, items that need it stop with "Turned off in Account → AI". |
| FR-90-19 | Lookups Claude asks for in one step run in parallel, up to 4 at once, each as the person (D-90-5 A). Answers go back to Claude in the order asked. |

### 6.4 WP4 Retry the right failures

| ID | Requirement |
|---|---|
| FR-90-20 | Every failure has a **kind**: `TEMPORARY` (database timeout, lock, no free connection, item locked by another save, service briefly unavailable), `FIX_INPUT` (a rule or a field is wrong), `NOT_ALLOWED` (a box is off, or not the person's item), `NOT_FOUND` (code or parent missing), `CHANGED` (edited since approval and no longer passes). |
| FR-90-21 | Only `TEMPORARY` is retried automatically: up to 5 tries, waiting about 2, 4, 8, 16 and 32 s with ±20% randomness (D-90-3 A). After the fifth try the item is "Could not save yet" and waits for **Retry failed**. Other kinds are never retried automatically. |
| FR-90-22 | **Retry failed** runs again only the failed and skipped items, with new tries; `FIX_INPUT` items run again only after they are changed (**Fix with the assistant** sends the failed rows and reasons to the chat, which proposes a corrected batch). |
| FR-90-23 | A failure message is plain words about the item, never a stack trace: "T-new 'Book the clinic visit': the due date is after its step's target date (12 Jan)." |

### 6.5 WP5 See it happen

| ID | Requirement |
|---|---|
| FR-90-24 | After approval the card becomes a **progress card**: a bar, "18 of 24 done · 1 failed · 5 waiting", and the rows with a state each (waiting, running, retrying (try 2 of 5), done with its new code and link, skipped, failed with its reason). It updates live while the chat is open (server-sent events, falling back to asking every 2 s) and shows the latest state after a reload or on another device. |
| FR-90-25 | When a batch ends, the assistant writes one short message: what was saved, what failed and why, and the next step. This is one Claude request (with a plain fallback text if AI is unavailable or the daily limit is reached). |
| FR-90-26 | **Undo all** undoes every saved item of the batch, newest first, as one action, for 7 days, using the change log; it says what it could not undo (an item changed later). |
| FR-90-27 | A batch still running when the person leaves goes on. The Assistant button shows a small progress ring; with V87 device notifications on, a finished batch sends one notification ("24 tasks added, 1 needs you"). |
| FR-90-28 | **Account → AI** lists the person's batches of the last 30 days (title, when, counts, state) with Open, Retry failed and Undo all. |

### 6.6 WP6 The Claude connector

| ID | Requirement |
|---|---|
| FR-90-29 | New tools: `start_plan_batch` (the same rows as `preview_plan_changes`, plus the kinds of FR-90-02; a write tool, so Claude asks the person first; it answers at once with `batch_id` and the dry-run counts), `get_plan_batch` (states and new codes), `retry_plan_batch`, `cancel_plan_batch`. `preview_plan_changes` and `apply_plan_changes` keep working; `apply_plan_changes` saves through a batch with partial success (FR-90-13), and says which rows failed. |
| FR-90-30 | Every add and change tool accepts an optional `request_id`. The same `request_id` from the same person within 24 hours returns the first answer and changes nothing more (RC-10). |
| FR-90-31 | Every tool error carries its kind (FR-90-20) and, for `TEMPORARY` and rate limits, `retry_after_seconds`. The text tells Claude what to do: "Temporary: try this item again in 8 seconds" or "Do not retry: fix the due date". |
| FR-90-32 | A batch counts as **one** call against the 60-a-minute limit; `get_plan_batch` has its own allowance (60 a minute), so watching progress never uses up the limit. |
| FR-90-33 | Phase 1 checks whether Claude's connector supports MCP's newer "tasks" for long-running tool calls. If it does, `start_plan_batch` also answers as a task that Claude can follow; if not, `batch_id` and `get_plan_batch` are used. Either way the work is the same batch. |
| FR-90-34 | The Claude client used by the Assistant retries an overloaded or rate-limited API (429, 529 and 5xx) with growing waits that respect the API's "retry after", up to 4 times before a step starts, and once more after a stream lost mid-step, from the last completed step. Lookups already run are not repeated. |

### 6.7 WP7 Measure and watch

| ID | Requirement |
|---|---|
| FR-90-35 | Each batch and item records its timings, tries and failure kind. The program admin sees weekly counts only: batches, items, success rate, failures by kind, median time. No names, titles or text; counts below 10 people are withheld (as V87). |
| FR-90-36 | Logs carry the batch id and row, never the person's text. |
| FR-90-37 | The V84 test set gets batch cases (FR-90-40); the eval run reports items asked, items in the batch table, saved, failed by kind. |

### 6.8 Tests

| ID | Requirement |
|---|---|
| FR-90-38 | Fault injection: tests make chosen saves time out, lock or lose the connection, and check retries, no duplicates, partial success and the order rules. |
| FR-90-39 | A restart test: stop the worker mid-batch; on start, the batch finishes with no duplicate and no lost item. |
| FR-90-40 | V90 test set, at least 20 cases, including: 5 vision areas; 12 tasks under one step; 1 dream with 4 goals, 12 steps and 30 tasks; 3 obstacles with 2 helpers each; mixed edits and adds; one invalid row among 40; an item edited between approval and run; the archive box off. Run before (phase 1 baseline) and after. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-90-01 | A 50-task batch finishes in under 30 s on the production server size, with web pages still answering in under 1 s meanwhile. |
| NFR-90-02 | The worker never holds more than 3 of the 5 database connections; a full pool is a `TEMPORARY` error, not a crash. |
| NFR-90-03 | Memory: a 200-row batch adds under 20 MB while running. |
| NFR-90-04 | Security: every item runs as its person with their current boxes; batch ids are random and checked against the person on every read; a batch from the connector is tied to its grant, like previews today. Threat model updated (duplicate and replay, a stolen batch id, cancelling another person's batch). |
| NFR-90-05 | Nothing in a batch is ever sent to Claude except the short end summary (FR-90-25), which follows the person's AI consent (V9). |
| NFR-90-06 | Accessibility: the batch and progress cards work with the keyboard and a screen reader; progress is announced at most every 10 s and at the end; 44 px controls on touch screens. |
| NFR-90-07 | Every new string has a Khmer draft in `docs/km-review-v90.csv`. |
| NFR-90-08 | Old batches and their items are deleted 90 days after they end (technical records, like used reminder links); the change log and Undo keep their own 7-day rule. |

### Business rules

| ID | Rule |
|---|---|
| BR-90-1 | Nothing changes before the person approves the batch (V83). |
| BR-90-2 | A permanent failure is never retried automatically; a temporary one at most 5 times. |
| BR-90-3 | An item is saved at most once, whatever happens. |
| BR-90-4 | A child is never saved under a parent that failed. |
| BR-90-5 | One batch per person runs at a time; others wait in order. |

### Data and API (outline; final names in the build)

| Item | Purpose |
|---|---|
| `plan_batches` (id, user, source ASSISTANT/CONNECTOR, grant, conversation, message, title, state QUEUED/RUNNING/DONE/PARTLY_DONE/CANCELLED/EXPIRED, counts, created, approved, started, finished) | FR-90-07 to FR-90-28 |
| `plan_batch_items` (batch, row, ref, parent ref, kind, action, input, state READY/WAITING/RUNNING/RETRYING/DONE/SKIPPED/FAILED/UNTICKED/CANCELLED, tries, next try at, failure kind, message, new code, change id, request id) | FR-90-12 to FR-90-23 |
| `connector_changes.request_id` (unique per person, 24 h) | FR-90-17, FR-90-30 |
| `POST /api/assistant/batches/{id}/approve`, `/cancel`, `/retry`; `GET /api/assistant/batches/{id}` and `/events` (SSE); `GET /api/assistant/batches` | Chat and Account → AI |
| MCP tools `start_plan_batch`, `get_plan_batch`, `retry_plan_batch`, `cancel_plan_batch` | FR-90-29 |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-90-01 | Phase 1: the V90 test set is run on today's code and the results are recorded here as the baseline (expected: RC-1 to RC-6 reproduced). |
| AC-90-02 | I ask: "Add 5 vision areas: Career, Health, Family, Finance, Learning." I see one table with 5 rows, approve once, and all 5 are added. |
| AC-90-03 | I ask for a dream with 4 goals, 3 steps each and 2 or 3 tasks per step. One table shows the tree; one approval saves it all, in the right order and places. |
| AC-90-04 | I ask for 6 tasks. All 6 appear in the table; none is silently missing. |
| AC-90-05 | One of 40 rows breaks a rule. The table shows it unticked with the reason; the other 39 are saved; **Fix with the assistant** gives me a corrected row. |
| AC-90-06 | During a batch the database is made to time out twice for one item. The progress shows "retrying (try 2 of 5)", then done. No duplicate exists. |
| AC-90-07 | I close the tab after approving 50 tasks. I come back: the batch is done, with the end message in the chat. |
| AC-90-08 | The server restarts mid-batch. After it starts, the batch finishes; nothing is missing or doubled. |
| AC-90-09 | I edit a task by hand after approving a batch that changes it; the row says "changed since you approved" and the others are saved. |
| AC-90-10 | **Undo all** puts the plan back as it was before the batch. |
| AC-90-11 | I turn off "Archive" during a batch with archive rows: those stop with the box note; others go on. |
| AC-90-12 | From claude.ai, I ask to add 30 tasks. Claude asks me once, starts a batch and reports progress; all 30 are added with no limit message. |
| AC-90-13 | claude.ai sends the same `add_task` twice with one `request_id`: one task exists. |
| AC-90-14 | While a 50-item batch runs, other pages of the app still open in under 1 s. |
| AC-90-15 | The admin sees counts and success rate per week, and no titles or names. |
| AC-90-16 | The batch and progress cards work in Khmer, with the keyboard, and at 360 px. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 Decide and measure | D-90-1 to D-90-7; build the V90 test set; run it on today's code (AC-90-01); check MCP tasks support in Claude (FR-90-33) | Baseline numbers; answers recorded |
| 2 Quick fixes in the loop | FR-90-04 (no lost refusals), FR-90-05 (cut-off steps), FR-90-19 (parallel lookups), FR-90-34 (Claude retries); steps up to 16,000 tokens | Fewer silent failures straight away, no data model change |
| 3 Batch engine | DL-90-1, DL-90-2; FR-90-12 to FR-90-23; fault-injection and restart tests | Background, parallel, retried, no duplicates |
| 4 Assistant batches | FR-90-01 to FR-90-03, FR-90-06 to FR-90-11, FR-90-24 to FR-90-28 | One table, one approval, live progress, Undo all |
| 5 Connector | FR-90-29 to FR-90-33 | Same batches from claude.ai |
| 6 Measure and finish | FR-90-35 to FR-90-40, threat model, Khmer drafts, docs, UAT script | AC-90-01 to AC-90-16 checked; before and after numbers |

Phase 2 is small and useful on its own. It can be released first.

### Phase 1 results

**Baseline (AC-90-01), measured with a stand-in for Claude.** There is no Claude API key where this was built, so the
24 cases of `backend/src/test/resources/assistant-batch-eval/cases.json` ran through the real tool loop, approvals and
database with a scripted reply that asks for every change of the case in one step (rows go through a preview, then
apply), and every card shown was approved. This measures what the **app** loses, not how well Claude plans. A step
over 4,096 tokens, estimated at 3.5 characters a token, counts as cut off. **111 of 363 items asked for were saved
(31%)**; 351 of the 363 are valid. (The first run said 107: case BE-16 had wrong fields for a milestone, a mistake in the
test case. It was corrected and run again on the same old code.)

| Case | Asked | Approvals | Saved |
| --- | --- | --- | --- |
| BE-01 5 vision areas | 5 | 3 | 3 |
| BE-02 12 tasks under one step | 12 | 3 | 3 |
| BE-03 1 dream, 4 goals, 12 steps, 30 tasks | 47 | 1 | 47 |
| BE-04 3 obstacles with 2 helpers each | 9 | 3 | 1 |
| BE-05 mixed edits and adds | 8 | 1 | 8 |
| BE-06 one invalid row among 40 | 40 | 1 | 0 |
| BE-07 an item edited between approval and run | 5 | 1 | 0 |
| BE-08 archive box off | 5 | 3 | 3 |
| BE-09 6 tasks | 6 | 3 | 3 |
| BE-10 4 partners | 4 | 3 | 3 |
| BE-11 a new area, dream, goal, step and task in one go | 5 | 3 | 1 |
| BE-12 150 rows in one go | 150 | 0 | 0 |
| BE-13 9 lookups, then 4 tasks | 4 | 0 | 0 |
| BE-14 5 draft messages | 5 | 3 | 3 |
| BE-15 4 reviews | 4 | 3 | 3 |
| BE-16 4 milestones | 4 | 1 | 4 |
| BE-17 4 moves | 4 | 3 | 3 |
| BE-18 two of five are already there | 5 | 1 | 3 |
| BE-19 5 status changes, one without its reason | 5 | 3 | 3 |
| BE-20 6 tasks in Khmer | 6 | 3 | 3 |
| BE-21 one of 8 has a date nobody can read | 8 | 3 | 3 |
| BE-22 6 helpers, one of an unknown kind | 6 | 3 | 2 |
| BE-23 4 goals with 2 steps each under one dream | 12 | 1 | 12 |
| BE-24 a child under a parent that breaks a rule | 4 | 1 | 0 |
| **All** | 363 | | 111 |

RC-1 (BE-13), RC-2 and RC-3 (BE-01, BE-02, BE-09), RC-4 (BE-04, BE-11), RC-5 (BE-06, BE-07, BE-24) and RC-6
(BE-12) are reproduced. A run with the real API is still to do by a person with a key.

**MCP "tasks" (FR-90-33): not settled, so `batch_id` with `get_plan_batch` is used.** The server speaks MCP up to
version 2025-06-18 with its own JSON-RPC code and no MCP library; tasks are not part of that version, and nothing in
the code or its libraries says whether Claude's connector would follow one. A person can check this with claude.ai
later; the batch would stay the same.

### Phase 6 results

**After V90, the same 24 cases with the same stand-in for Claude (FR-90-40): 351 of 363 items were saved, which is every
one of the 351 valid items (100%), with one approval for each case.** Before: 111 of 363 (31%), with up to 3 approvals. As
before, this measures what the app loses, not how well Claude plans.

| Case | Asked | Saved before | Saved after | What happened to the rest |
| --- | --- | --- | --- | --- |
| BE-01 | 5 | 3 | 5 | |
| BE-02 | 12 | 3 | 12 | |
| BE-03 | 47 | 47 | 47 | |
| BE-04 | 9 | 1 | 9 | |
| BE-05 | 8 | 8 | 8 | |
| BE-06 | 40 | 0 | 39 | 1 refused with its reason |
| BE-07 | 5 | 0 | 4 | 1 "Changed since you approved." |
| BE-08 | 5 | 3 | 3 | 2 refused: the archive box is off |
| BE-09 | 6 | 3 | 6 | |
| BE-10 | 4 | 3 | 4 | |
| BE-11 | 5 | 1 | 5 | |
| BE-12 | 150 | 0 | 150 | |
| BE-13 | 4 | 0 | 4 | |
| BE-14 | 5 | 3 | 5 | |
| BE-15 | 4 | 3 | 4 | |
| BE-16 | 4 | 4 | 4 | |
| BE-17 | 4 | 3 | 4 | |
| BE-18 | 5 | 3 | 3 | 2 already in the plan |
| BE-19 | 5 | 3 | 4 | 1 refused: no reason for the block |
| BE-20 | 6 | 3 | 6 | |
| BE-21 | 8 | 3 | 7 | 1 refused: a date nobody can read |
| BE-22 | 6 | 2 | 5 | 1 refused: unknown kind |
| BE-23 | 12 | 12 | 12 | |
| BE-24 | 4 | 0 | 1 | 1 refused, and its 2 children with it |

`AssistantBatchEvalTests` runs it again and writes `backend/target/assistant-batch-eval.md`.

**Speed and restart, on the build machine with PostgreSQL 16** (not the production server size, so NFR-90-01 and AC-90-14
still need a check there): 50 tasks were tried, approved and saved in 2.0 s in all, and 200 in 11.6 s; the tasks list asked
for again and again meanwhile never took more than 0.03 s. The server was killed (not stopped) with 30 of 200 tasks saved.
After it started again the batch finished by itself with 200 tasks, each once.

### Build note: how the build differs or decides

- **Claims (FR-90-12).** An item is claimed with a short lock on its batch, a conditional update, a token and a 90-second
  lease, not `SKIP LOCKED`, so the same SQL runs on PostgreSQL and H2. An item a stopped server held goes on after its lease.
- **"At most 3 at once" (FR-90-14)** counts for each server instance. With two instances it is up to 6 in all.
- **Five tries (FR-90-21)** are the five automatic ones after the first save; "try 2 of 5" is the second of those.
- **Order (FR-90-15).** An item that waits for its next try also holds back the later items of the same dream, so the order
  in the plan stays as shown. Items of other dreams go on.
- **"Changed since you approved" (FR-90-10)** compares only the fields the row changes. **Retry failed** then saves over it.
- **Already there (FR-90-03)** means the same title under the same parent, for plan items and vision areas only.
- **Undo all (FR-90-26)** keeps the parents of items it could not undo, and asks once more before it starts.
- **One change** that is ready still shows as the V83 card. Two or more, or a refused one, are the table.
- **More than 30 rows:** the card shows the first 30 and every row with a problem, then **Show all**.
- **Fix with the assistant (FR-90-22)** is on the card in the chat, not in the list under Account → AI.
- **The end message and the phone message (FR-90-25, FR-90-27)** are for assistant batches. A connector batch ends in Claude.
  If the server stops exactly between claiming and writing the message, the message is lost; the card is still right.
- **The live stream** stops while the tab is hidden, so the person counts as away and gets the phone message.
- **Reasons** of a rule come from the server in English, as in V83. The fixed ones have a Khmer draft.
- **Rows with `run_action`** are not tried before the approval, because some actions cannot be taken back in a trial.
- `apply_plan_changes` now saves what it can and names the rows that failed. It answers "Nothing was saved" only when none was.

### Tests to add

- Unit: error kinds for each exception; retry waits and the 5-try cap; order rules (parent first, same parent in
  order); unticking a parent; request id reuse; cancel; box turned off mid-way.
- Integration (H2 and PostgreSQL in CI): claims with two workers; restart mid-batch; partial success; Undo all.
- Loop tests with the stub Claude server: 6 change calls in one step all reach the table; refusals reach Claude;
  a cut-off tool call; parallel lookups keep answer order; 429 then success.
- Connector: `start_plan_batch` to `get_plan_batch`; `request_id`; `retry_after_seconds`; batch counted as one call.
- Frontend: batch card (tree, ticks, counts), progress card states, reconnect after reload.
- Browser: approve a 30-row batch and watch it finish at 1,280 px and 360 px.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| A big batch makes the app slow for everyone | At most 3 items at once across the server; one batch per person; NFR-90-01 and NFR-90-02 tested at production size |
| Retries create duplicates | Request id on every item, checked before saving (FR-90-17); fault-injection tests |
| People approve a big table without reading it | Rows grouped as a tree, counts on top, refused rows unticked, Undo all for 7 days |
| Partial success leaves a half-built plan | Children never saved under a failed parent; the end message lists what is missing; Retry failed and Fix with the assistant |
| Claude still splits a batch over several messages | Each message's changes become one table; the instructions say to put the whole plan in one message; the test set measures it |
| MCP tasks are not supported by Claude's connector yet | `batch_id` with `get_plan_batch` works without it (FR-90-33) |
| Another agent changes the assistant files | The batch code is a new package; the loop gets small, separate changes; merge `origin/main` before each phase |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-90-1 to D-90-7; UAT with a real plan |
| Program admin | Checks the weekly counts after release |
| Khmer reviewer | Reviews `docs/km-review-v90.csv` |
| Developer (Claude Code) | Builds phases 1 to 6 on its own branch, tests and documentation |

### Open questions

1. If batches are used a lot, should the Render plan get a full CPU, so `BATCH_PARALLEL` can go to 5? (Proposed:
   decide after a month of the admin counts.)
2. Should a coach be able to send a ready-made batch (a template plan) to a participant to approve? (Proposed: a later
   BRD; it touches rule 14.)
3. Is 24 hours right for an unapproved batch card (FR-90-10), or should it match the 7-day undo? (Proposed: 24 hours.)
4. Should Excel import (Phase 8) use the same batch engine, for progress and Retry failed? (Proposed: yes, in a later
   BRD; the engine is built to allow it.)

### Other candidates considered for V90

| Candidate | Why not now |
|---|---|
| Retry every failure until it succeeds | Permanent failures never succeed: endless cost, rate limits and duplicates (D-90-3 B) |
| A message broker (RabbitMQ, Kafka) or Redis queue | A new service to run and pay for; a database table with row locks is enough at this size |
| Unlimited parallel saves | 5 database connections and half a CPU; would cause the failures we are fixing |
| Letting the assistant save without approval for "small" batches | Breaks the V83 rule that every change is approved |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-90-1 to D-90-7 | |
