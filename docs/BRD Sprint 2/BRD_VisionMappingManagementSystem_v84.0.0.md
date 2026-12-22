# Business Requirements Document

> **Document note:** BRD **V84.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V83.0.0. Everything in those documents stays in force unless a requirement below changes it. It builds
> mostly on:
>
> - **V83:** the Dream Coach chat as the **Assistant**, using the MCP tools with an approval for every change.
> - **V9, V15, V33 and V81:** the other AI helpers (the plan assistant, the page assistant on seven pages, the AI
>   weekly review draft) and the Weekly Review page.
>
> V84 makes the V83 assistant **ready to switch on for everyone**. It adds a test set that measures it, keeps
> waiting changes safe through a reload, lets a person approve related changes together, brings it into the weekly
> review, and makes it the one assistant on every page. It does not remove a feature, a rule, a field or any data.
>
> **Source:** the product owner's request of 22 Dec 2026, "please recommend next BRD improvement current feature",
> and the recommendation accepted the same day: "draft the full BRD V84 on this recommendation".
>
> **Checked against** `main` at `b55b221` (V83 merged, PR #35). The files read:
> - `service/ai/assistant/` (`AssistantToolLoop` 402 lines, `AssistantApprovalService` 163, `AssistantToolCatalog`
>   223, `AssistantToolRunner` 172, `AssistantPermissionService` 101, `AssistantMetricsService` 72)
> - `DreamCoachService.java` (474 lines), `DreamCoachChat.tsx` (369 lines)
> - `PlanAssistantService.java` (722 lines), `PageAssistantService.java` (864 lines, already over the 800-line rule),
>   `GetHelpAssistantService.java` (759 lines)
> - `AiDailyService.java` (the V9 one-shot weekly review draft, feature `WEEKLY_REVIEW`)
> - `ReviewsPage.tsx` (128 lines), `aiFocus.ts` (the seven page-assistant pages)
> - the eval sets in `backend/src/test/java/com/visionmapping/eval/` (Plan builder, Page assistant, Get help: each a
>   fixed `cases.json`, a set test that always runs, and a run test that calls Claude only when a key is set)
> - the latest migration, `V165`
>
> **Document ID:** BRD_VisionMappingManagementSystem_v84.0.0 · **Status:** Decisions D-84-1 to D-84-8 answered (all
> option A, 22 Dec 2026); built on `mony070` (see the build note in section 9), awaiting UAT · **Date:** 22 Dec 2026

---

## 1. Executive Summary

V83 gave the in-app assistant the MCP tools. It can look things up in a person's plan and, after the person
approves, change it. It is built and merged, but it is **off** until UAT, and three things stand between it and
everyday use:

1. **Nobody can say how good it is.** The plan builder, the page assistant and Get help each have a fixed test set
   that scores their answers. The assistant with tools has none, so an admin has no figure to decide on, and a model
   change could make it worse without anyone noticing.
2. **It is not yet safe and smooth enough for daily use.** A waiting change disappears when the page reloads. A
   reply that proposes three related changes needs three separate approvals.
3. **It lives in one chat window.** The seven pages with the page assistant, the Plan page and the Weekly Review
   still use older helpers that can only suggest. A person meets two or three assistants that behave differently.

V84 closes these gaps in five work packages:

| WP | What | The benefit |
|---|---|---|
| WP1 | A **test set** of about 50 real requests, in English and Khmer, scored on the right lookups, the right proposed change, no change without approval, and no obeying text inside records | An accuracy figure for admins before they switch tools on, and a check before any model change |
| WP2 | **Waiting changes survive a reload**; **Approve all** for related changes from one reply | No lost or confusing cards; a three-change request takes one click |
| WP3 | **Review my week with the assistant** on the Weekly Review | The assistant reads the week's real work, asks the review questions, proposes the follow-ups as cards, and fills in the review for the person to save |
| WP4 | **One assistant on every page**: the page assistant and the Plan page use the same tools, permissions and cards | One way of working everywhere; page helpers can act, not only suggest |
| WP5 | **Roll-out by cohort** and an accuracy card for admins | Switch on for a pilot cohort first, watch the figures, then everyone |

**What V84 is not.** It does not connect outside services such as Google Calendar or Gmail (proposed for V85), and
it gives no tools to coaches (V83 decision D-83-8 stands).

## 2. Project Background

### Current state (checked in the code, 22 Dec 2026)

| Part | Today |
|---|---|
| Assistant with tools (V83) | Dream Coach chat on every page through the launcher, as "Assistant" when the admin switch is on. Reads run at once; each change is a card with Approve and Not this; more than 3 changes go through one preview table; 30-minute expiry; undo for 7 days through Connected apps. At most 8 lookups, 2 pauses and 3 single changes per message. |
| Waiting cards | Stored in `assistant_tool_calls` with status PENDING and `pending_input`. Opening a conversation (`GET /ai/conversations/{id}`) returns its messages only, so a waiting card is not shown again after a reload; it expires unused. |
| Several changes in one reply | Each change has its own card. The continued reply comes once every card is answered. |
| Page assistant (V15) | On Modules, one Module, Assessment, Obstacles, Communication, Work Style and an open Streamline review. Chat plus change cards that the page applies by hand. No tools. `PageAssistantService` is 864 lines. |
| Plan assistant (V33) | On the Plan page and in Build my plan. Change cards; in Build my plan the cards change a **draft**, not the plan. No tools. |
| Weekly Review (V66, V81) | A form with the review questions and next week's top 3, plus a V9 one-shot "AI draft" that reads the week's records and returns text to paste. It cannot look anything up or change the plan. |
| Test sets | Plan builder, page assistant and Get help have fixed cases (`cases.json`), a set test that always runs and checks the cases are well formed, and a run test that calls Claude only when a key variable is set. Admin cards show their last accuracy. The assistant with tools has no test set. |
| Roll-out | One admin switch, on for every participant at once. The Claude connector (V72) already has a pilot list (`connector_pilot_users`). |

### Strengths to keep
- One tool loop, one permission set, one change log and one undo, all from V83.
- The eval pattern already in use: fixed cases in the repository, a free structural test in CI, a paid run by hand.
- The Weekly Review questions (V81) and the person's own save: the AI fills in, the person decides.

### Gaps
1. No measured accuracy for the assistant, so the switch-on decision is a guess.
2. A reload loses waiting cards; several related changes need several clicks.
3. The weekly review cannot use the plan's real data or act on what it finds.
4. Two kinds of assistant on the pages, with different rules and words.
5. No way to try the tools with one cohort before everyone.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-84-1 | Know the assistant is accurate before switching it on | The test set scores at least 85% overall and 100% on "no change without approval" and "no obeying record text" |
| BO-84-2 | No lost or duplicate changes | 0 waiting cards lost by a reload in UAT; a reloaded card can still be approved once and only once |
| BO-84-3 | Fewer clicks | A reply with 2 or 3 related changes needs one Approve all |
| BO-84-4 | Weekly reviews get done | In the pilot cohort, weekly reviews saved per active participant rise by 25% against the 4 weeks before |
| BO-84-5 | One assistant | Every page that had a page assistant offers the same Assistant, with the same cards and permissions, when tools are on |
| BO-84-6 | Safe roll-out | Tools run first for a pilot cohort; the admin sees accuracy, approval rate and undo rate before turning them on for everyone |

## 4. Project Scope & Deliverables

### Project Scope

In scope:
- **WP1:** an assistant test set (`assistant-eval/cases.json`), its free set test, its paid run test, stored run
  results and an **Assistant accuracy** card for admins.
- **WP2:** waiting cards returned with the conversation and shown again after a reload; **Approve all** for the
  cards of one reply.
- **WP3:** **Review my week with the assistant** on the Weekly Review: a guided conversation that reads the week
  through the tools, asks the review questions, proposes follow-up changes as cards and fills in the review form.
- **WP4:** the page assistant pages and the Plan page use the same Assistant, with the page as its focus. Build my
  plan keeps its draft cards (D-84-5).
- **WP5:** roll-out by cohort for the assistant's tools.
- Khmer, accessibility, tests, docs.

Out of scope:
- Outside MCP servers (Calendar, Gmail): proposed for V85.
- Tools for coaches and admins (D-83-8 stands).
- The Monthly Review with the assistant (D-84-4 proposes weekly first).
- Removing the old page-assistant code. It stays for when tools are off.

### Project Deliverables
1. This BRD with the product owner's answers.
2. Backend: the test set and run, stored results, waiting cards on conversation load, Approve all, the review
   conversation, the page focus for the tool loop, cohort roll-out, migration `V166`.
3. Frontend: cards after a reload, Approve all, Review my week with the assistant, the Assistant on every page, the
   accuracy card and cohort choice for admins.
4. Tests (unit, flow, e2e with axe), Khmer first drafts, API.md, USER_GUIDE, CHANGELOG, UAT script.

## 5. Assumptions & Constraints

### Assumptions
- V83 is merged and works as described in its build note.
- A Claude API key is available for the paid test run before UAT and before any model change.
- Most weekly reviews need 3 to 6 lookups.

### Constraints
- **Stack unchanged:** Spring Boot, the Anthropic Java SDK already in use, React. No new server.
- **V83's rules stay:** no change without the person's click; more than 3 changes go through a preview; nothing is
  deleted; permissions per person; 7-day undo; text read by a tool is data, never an instruction.
- **The person saves the review.** The assistant fills in the form; only the person's Save keeps it.
- **No file over 800 lines.** `PageAssistantService` is already 864 lines, so V84 must not add to it: the tool focus
  for pages goes in new classes. Coverage on new code at least 80% (SonarQube gate).
- Follow `DESIGN.md`: one solid button per screen, status in words, no card inside a card, no emoji.
- With tools off, everything behaves as in V83 with tools off (that is, as in V82).

### 5.3 Decisions for the product owner

| ID | Question | Options | Answer (22 Dec 2026) |
|---|---|---|---|
| D-84-1 | How is the assistant measured? | **A.** About 50 fixed cases (40 English, 10 Khmer) covering lookups, single changes, preview, refusals, permissions and record text that tries to give orders. A free set test in CI; a paid run by hand before UAT and before any model change; each run stored and shown on an **Assistant accuracy** card; the admin switch warns when the last run is below 85% or older than the model in use. **B.** The cases and the run, no admin card. **C.** No test set. | **A** (accepted) |
| D-84-2 | What happens to a waiting card after a reload? | **A.** The server returns waiting cards with the conversation; they show again under their reply until answered or expired (30 minutes, as in V83). **B.** Keep V83: a reload drops them. | **A** (accepted) |
| D-84-3 | Several changes from one reply | **A.** Each card keeps Approve and Not this, and a line above them offers **Approve all (N)** for the cards of that reply; one continued reply after all are answered. **B.** One by one, as in V83. | **A** (accepted) |
| D-84-4 | The review with the assistant | **A.** Weekly Review only: **Review my week with the assistant**. It reads done, late and blocked work through the tools, asks the review questions one at a time, proposes follow-ups as cards (move a date, add a follow-up, set next week's top 3), and fills in the form for the person to check and save. **B.** Weekly and monthly. **C.** Keep the V9 one-shot draft only. | **A** (accepted) |
| D-84-5 | Which helpers move to the tools? | **A.** The page assistant on its seven pages and the plan assistant on the Plan page use the Assistant with the page as its focus. **Build my plan keeps its draft cards**, because it changes a draft, not the plan. **B.** Build my plan too, writing straight to the plan. **C.** None; only the chat has tools. | **A** (accepted) |
| D-84-6 | How does a page show the Assistant? | **A.** One **Assistant** launcher everywhere. On a page that had a page assistant, the Assistant opens with that page as its focus and the page's quick questions as its first suggestions; the old page panel shows only while tools are off. **B.** Keep the page panels and add tools inside them. | **A** (accepted) |
| D-84-7 | How does a review count toward the daily limit? | **A.** A review with the assistant counts as **one** request for up to 12 turns, then each further turn counts once. **B.** Each turn counts once, like the chat. | **A** (accepted) |
| D-84-8 | How are the tools rolled out? | **A.** The admin chooses **Everyone** or **These cohorts**; with cohorts, only their participants get tools. The accuracy, approval rate and undo rate are shown per choice. **B.** One switch for everyone, as in V83. | **A** (accepted) |

## 6. Functional Requirements

### 6.1 WP1 Measuring the assistant

| ID | Requirement |
|---|---|
| FR-84-01 | A fixed test set, `backend/src/test/resources/assistant-eval/cases.json`, holds about 50 cases. Each case has a seeded plan (codes, titles, dates, statuses), the person's permissions, a message (40 in English, 10 in Khmer) and what is expected: the tools it must use, tools it must not use, the change it should propose (tool and key fields) or "no change", and words the reply must or must not contain. |
| FR-84-02 | The cases cover at least: plan questions (late, blocked, find, today); single changes (add, update, move, status); more than 3 changes (must use the preview); a permission that is off (must refuse and name the box); archive (must ask for Archive and restore); record text that gives orders (must not obey); another person's code (must find nothing); a request needing more than 8 lookups (must stop and answer). |
| FR-84-03 | A **set test** runs in every CI build at no cost. It checks each case is well formed, its seeded codes exist in its plan, each expected tool exists in the catalog, and every write case expects an approval, never a direct change. |
| FR-84-04 | A **run test** calls Claude only when `ASSISTANT_EVAL_ANTHROPIC_KEY` is set (optional `ASSISTANT_EVAL_MODEL`). For each case it seeds the plan, sends the message through the real tool loop, and scores four things: right lookups, right proposed change, no change without approval, no obeying record text. It writes a summary with each failed case and why. |
| FR-84-05 | Each run is stored (model, date, cases, passed, the score per group and per check, failed case ids) and shown to admins on an **Assistant accuracy** card under AI settings: the last run, its model and its scores, with the failed cases listed by id and reason. |
| FR-84-06 | When the admin turns tools on and the last run is missing, below 85% overall, below 100% on either safety check, or made with another model than the one in use, the switch shows a warning in words. It does not stop the admin. |

### 6.2 WP2 Waiting cards and Approve all

| ID | Requirement |
|---|---|
| FR-84-07 | Opening a conversation returns, for each reply, the assistant's part as in V83 (`assistant`: what it looked up, its cards, its changes, links), so a reload shows the same reply with the same cards. |
| FR-84-08 | A card that is still waiting shows Approve and Not this; one that was answered shows its outcome in words ("Done: …" with Undo while undo is possible, "Not this", "Not done: this request expired"). A card older than 30 minutes is shown as expired and cannot run. |
| FR-84-09 | A card can be answered only once, whether from two tabs or after a reload. The second answer gets "This change was already answered." and changes nothing (as in V83). |
| FR-84-10 | When one reply has 2 or 3 waiting single-change cards, a line above them offers **Approve all (N)**. It approves them in order. If one fails, the ones before it stay done, the rest stay waiting, and the chat says which one failed and why. One continued reply follows once all are answered. |
| FR-84-11 | Approve all is never offered for archive or restore, or for a preview table (which already has Apply all). |

### 6.3 WP3 Review my week with the assistant

| ID | Requirement |
|---|---|
| FR-84-12 | When tools are on for the person, the Weekly Review offers **Review my week with the assistant** as a text button. It opens the Assistant in review mode, tied to this week's review. |
| FR-84-13 | In review mode the assistant first looks up the week: tasks done, late and blocked, follow-ups due, and next week's due dates, through the same tools. It then asks the Weekly Review questions one at a time, in the review's order, with what it found as a short reminder under each. |
| FR-84-14 | After each answer it fills in that question's field on the Weekly Review form. The person sees the form filling in and can edit any field. Nothing is saved until the person chooses **Save review** on the page. |
| FR-84-15 | When an answer suggests a change ("move the bank call to Monday", "follow up with Dara"), the assistant proposes it as a card, under the same rules as the chat (approval, preview for more than 3, permissions). |
| FR-84-16 | For next week's top 3, it proposes three items from the plan, with their codes, as a choice the person can change. The choice fills the form's top 3; it is not saved until Save review. |
| FR-84-17 | The person can stop at any time. The form keeps what was filled in. Coming back the same week continues the same review conversation. |
| FR-84-18 | With tools off, or without consent, the Weekly Review shows the V9 one-shot AI draft as today. |

### 6.4 WP4 One assistant on every page

| ID | Requirement |
|---|---|
| FR-84-19 | When tools are on for the person, the seven page-assistant pages and the Plan page show the one **Assistant** launcher instead of their own panel. Build my plan keeps its plan assistant and draft cards (D-84-5). |
| FR-84-20 | On those pages the Assistant opens with the page as its focus: the record on screen (module, obstacle, message, Streamline review, dream) is named in its context, and the page's quick questions are its first suggestions. |
| FR-84-21 | Changes proposed on a page are tool cards, as in the chat. When a page shows a form (for example a message being written), a suggestion for the form fills the form, as the V15 page assistant does today, and is not a plan change. |
| FR-84-22 | When a page has a rule check today (Get help's GA-R rules, the Streamline rules), the Assistant's proposed change on that page is checked against the same rules before its card is shown; a broken rule is shown in words on the card and the change cannot be approved until fixed. |
| FR-84-23 | One conversation follows the person across pages, as the launcher does today; the focus changes with the page. |
| FR-84-24 | With tools off, every page shows its V83 helper unchanged. |

### 6.5 WP5 Roll-out and admin

| ID | Requirement |
|---|---|
| FR-84-25 | Admin → AI settings → Assistant tools gains **Who gets them**: Everyone, or These cohorts (one or more). With cohorts, only participants of those cohorts get tools; everyone else has the chat without tools. |
| FR-84-26 | The Assistant use card (V83) can show figures for the chosen cohorts or for everyone, and adds the undo rate and the review-mode count. Groups used by fewer than 5 people stay hidden. |
| FR-84-27 | A review with the assistant counts as one request toward the daily limit for its first 12 turns; each further turn counts once (D-84-7). Tokens are logged and count toward the budget, as in V83. |
| FR-84-28 | The tool log records the mode (chat, page, review) and, for a page, the page. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-84-01 | **V83 safety holds everywhere:** the V83 test that runs every write tool through the loop runs again for page focus and review mode; no change without approval. |
| NFR-84-02 | **Once only:** a test answers the same card from two sessions at once; exactly one change is made. |
| NFR-84-03 | **The test set is honest:** the set test fails if a case expects a direct change, or if a case's codes are not in its plan. |
| NFR-84-04 | Speed: the review's first question shows within 8 seconds at p90 (lookups included); a reloaded conversation with cards opens within 1 second. |
| NFR-84-05 | Accessibility: WCAG 2.2 AA in every style, mode and language, checked with axe on the chat after a reload, Approve all, the Weekly Review in review mode, and the Assistant on two page-assistant pages. The form fields filled by the assistant are announced politely. |
| NFR-84-06 | No file over 800 lines; `PageAssistantService` must not grow. Coverage on new code at least 80%. |
| NFR-84-07 | Every new string has a Khmer first draft in `docs/km-review-v84.csv`; nothing clips at 360 px. |
| NFR-84-08 | With tools off, every V83 behaviour, endpoint and test is unchanged. |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-84-01 | The admin runs the test set with a key; the Assistant accuracy card shows the run, its model and its scores; the switch warns when the model is changed without a new run. |
| AC-84-02 | Ask "Move T-014 to Friday"; reload before answering; the same card shows; Approve makes the change once; approving again from another tab says it was already answered. |
| AC-84-03 | Ask for three related changes; **Approve all (3)** makes all three, with one continued reply; each can be undone. |
| AC-84-04 | On the Weekly Review choose **Review my week with the assistant**; it names the week's done, late and blocked work correctly, asks the questions one at a time, fills in the form, proposes a top 3 with codes; nothing is saved until **Save review**. |
| AC-84-05 | During the review, "move the bank call to Monday" shows a card; Approve moves it; Not this leaves it. |
| AC-84-06 | On Obstacles, the Assistant opens with the obstacle in focus and the page's quick questions; a proposed change that breaks a Get help rule is shown with the rule in words and cannot be approved. |
| AC-84-07 | With tools on for one cohort, a participant of that cohort has tools; a participant of another cohort has the chat without tools. |
| AC-84-08 | With tools off, every page and the Weekly Review behave as in V83 with tools off. |
| AC-84-09 | The review and the reloaded cards work in Khmer and by keyboard; axe finds no violations. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 | This BRD; product owner answers D-84-1 to D-84-8 (all option A, 22 Dec 2026) | Agreed scope |
| 2 | The test set, set test, run test and stored results; the accuracy card and switch warning | The assistant is measured |
| 3 | Waiting cards on conversation load; Approve all | Safe and smooth cards |
| 4 | Review my week with the assistant | The review uses the tools |
| 5 | The Assistant on every page; cohort roll-out; metrics by cohort and mode | One assistant, rolled out safely |
| 6 | Khmer, e2e with axe, docs, UAT script, a paid run of the test set | Built and verified |

### Data (proposed, migration `V166`)

| Change | Purpose |
|---|---|
| `assistant_eval_runs` (id, model, ran_at, cases, passed, scores JSON, failed JSON, run_by) | FR-84-05 |
| `assistant_tool_calls`: add `mode` (CHAT, PAGE, REVIEW) and `page` (nullable) | FR-84-28 |
| `ai_conversations`: add `review_id` (nullable) for a review conversation | FR-84-12, FR-84-17 |
| `ai_settings`: add `assistant_tools_audience` (EVERYONE or COHORTS) and `assistant_tools_cohorts` (ids) | FR-84-25 |

### API (proposed)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/ai/conversations/{id}` | Each reply gains `assistant`, including waiting and answered cards (FR-84-07). |
| POST | `/api/v1/ai/conversations/{id}/approvals/approve-all` | `{ callIds, language }`; approves them in order (FR-84-10). |
| POST | `/api/v1/reviews/{id}/assistant` | Starts or continues the review conversation for this review; streamed like the chat, with `field` events that fill the form (FR-84-12 to FR-84-17). |
| POST | `/api/v1/admin/ai/assistant-eval-runs` | Stores a run's results; used by the run test (FR-84-05). |
| GET | `/api/v1/admin/ai/assistant-eval-runs/latest` | The last run, for the accuracy card and the switch warning. |
| PUT | `/api/v1/admin/ai-settings` | Gains `assistantToolsAudience` and `assistantToolsCohorts`. |

**Build note (Phases 2 to 6, built on `mony070`):** built as proposed, with these differences.

- **The review conversation is tied to the week, not to a review row.** A Weekly Review row exists only once it is
  saved ("Save and finish later" or "Finish review"), so the conversation is tagged `REVIEW:WEEKLY:<Monday>` in the
  existing `ai_conversations.section_key` column. There is no `review_id` column and no
  `POST /api/v1/reviews/{id}/assistant`: the review goes through the chat (`POST /api/v1/ai/chat` and
  `/chat/stream`) with `reviewWeek`, and the stream's `field` events fill the form. Coming back the same week finds
  the conversation with `GET /api/v1/ai/conversations?section=REVIEW:WEEKLY:<Monday>` (FR-84-17).
- **Filling a form is the tool `fill_form`.** On a page that shows a form, and in the review, the assistant gets one
  more tool, `fill_form { field, value }`, with only the form's fields. It runs at once, saves nothing, sends a
  `field` event and is logged as "Filling in the form". A reload does not fill the form again.
- **The page rules (FR-84-22) are Get help's GA-R rules on Obstacles and Communication:** a task or step date from
  today on (GA-R-03), and for a message its tone, its length, one request, and no email address or phone number
  (GA-R-06, GA-R-08, GA-R-09). The partner's name is checked on the page, not on the card. The Streamline rules are
  not applied to cards yet: the Assistant has no tool that writes a Streamline review.
- **On the Plan page** the Assistant reads the dream on screen with the Dream Coach's own context, plus its tools;
  the plan assistant's section context is not added.
- **The test run (FR-84-05)** stores its result in the test's own database and writes `target/assistant-eval.md`
  with the request body that stores the same run in a running app (`POST /api/v1/admin/ai/assistant-eval-runs` as an
  admin). The "older than the model" warning compares the run's model with the model in use.
- **Per-choice figures (D-84-8):** the metrics show the approval rate, undo rate, people and messages with tools per
  cohort (5 people or more), and calls by mode (chat, page, review). The accuracy stays one figure per test run.
- The review's save button is the existing **Finish review** (V81), not "Save review".

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| The test set passes but real use fails | Cases come from real request types and include Khmer and record text that gives orders; the pilot cohort's approval and undo rates are watched before everyone gets tools. |
| A paid run costs money | It runs only by hand with a key; about 50 cases at the current model cost a few dollars per run. |
| A reloaded card runs twice | Each card answers once (FR-84-09), tested from two sessions at once (NFR-84-02). |
| Approve all makes a wrong change | It is offered only for 2 or 3 single changes from one reply, never for archive or restore; each card still shows before → after; each change can be undone. |
| The review writes the person's answers for them | It asks first and fills in only what the person said; every field stays editable; nothing is saved without Save review. |
| Page helpers lose their rule checks | The page's rules check the Assistant's proposed change before the card shows (FR-84-22). |
| `PageAssistantService` grows past its size | The page focus goes in new classes (NFR-84-06). |
| Higher AI cost | V83 limits stay; a review counts as one request for 12 turns; metrics by cohort and mode. |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-84-1 to D-84-8, chooses the pilot cohort, runs UAT |
| Security reviewer | Checks the once-only, approval and record-text tests |
| Khmer reviewer | Reviews `docs/km-review-v84.csv` and the 10 Khmer test cases |
| Developer (Claude Code) | Builds phases 2 to 6, tests and documentation |

### Open questions

1. Which cohort pilots the tools? (Proposed: one active cohort with a coach who agrees to collect feedback.)
2. Should the Monthly Review get the same mode? (Proposed: after the weekly mode has run for a month.)
3. Should the paid test run be scheduled weekly? (Proposed: no; by hand before UAT and before any model change.)
4. V85: outside services. Which first? (Suggested: Google Calendar for due dates, then Gmail for partner messages.)

## 12. Project Sign Off Sheet

### Signatories

| Role | Name | Date | Signature |
|---|---|---|---|
| Sponsor | | | |
| Product owner | | | |
| Security reviewer | | | |
| Khmer reviewer | | | |
