# BRD detail – V32: A faster, easier and more automatic Streamline AI

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V32 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Executive summary | BRD 30 made the Streamline AI useful. In use, five problems remain:<br>- **Waiting and paying twice.** Suggestions are not kept anywhere. Auto-suggest remembers only, in the browser session, that it has already run. A new tab, another device or the next day means a new request, a new wait (the answer arrives all at once, not word by word) and another request counted against the daily limit and the monthly cap.<br>- **One model for everything.** Short, structured suggestion cards use the same model as the long advice and the chat, so they are slower and cost more than they need to.<br>- **Apply all feels risky.** Apply all runs card by card, but nothing undoes the whole batch. A user who regrets a batch has to restore and re-edit items one at a time, so many users apply cards one by one instead.<br>- **Five waits per review.** Each stage asks the AI separately, so one review means five waits spread over five screens. Many reviews stop at stage 2 or 3.<br>- **"Automate" is partly a note.** Choosing REMIND only records the choice. The "cycle time doubled" candidate of BRD 27 §6.2 was never built (Q-30-2). Candidates the user dismisses are remembered only in that browser.<br>V32 fixes these with five features (§2). Every rule of BRD 27 and BRD 30 still applies. The AI **suggests only**, and nothing changes until the user applies a suggestion. The stage order lock stays. AI needs the user's consent and respects the daily limit and the monthly cap. The AI never sees names of people. Everything works without AI, and the page says why when AI is missing. |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 1. Fit analysis | **Need:** See suggestions again · **Today:** Auto-suggest once per browser session (D-30-5) · **Gap:** New tab, device or day means a new paid request and a wait<br>**Need:** Fast, cheap suggestion cards · **Today:** One model for all AI, plus the plan model (PB-FR-39) · **Gap:** No separate model for Streamline<br>**Need:** Apply many suggestions safely · **Today:** Apply all, stop on failure (D-30-6) · **Gap:** No undo for a batch<br>**Need:** Get through a review quickly · **Today:** One AI request per stage · **Gap:** Five waits and five screens<br>**Need:** Be reminded about a REMIND item · **Today:** The choice is recorded · **Gap:** Nothing is sent<br>**Need:** Spot steps that are slowing down · **Today:** Rule candidates without the cycle-time rule · **Gap:** §6.2 rule missing (Q-30-2); no nudge<br>**Need:** Dismiss a candidate · **Today:** Kept in that browser only · **Gap:** Comes back on other devices |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

6 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SFM-01` | Stage suggestion requests per completed review · **Target:** Down by at least 30% | Measuring the benefits | Target defined; result not recorded |
| `SFM-02` | Average Streamline AI cost per completed review · **Target:** Down by at least 30% | Measuring the benefits | Target defined; result not recorded |
| `SFM-03` | Share of applied cards applied through Apply selected or Apply all · **Target:** Up | Measuring the benefits | Target defined; result not recorded |
| `SFM-04` | Share of started reviews that reach stage 5 · **Target:** Up by at least 10 points | Measuring the benefits | Target defined; result not recorded |
| `SFM-05` | Reviews started from a nudge or the cycle-time-doubled candidate · **Target:** Counted; no target in V32 | Measuring the benefits | Target defined; result not recorded |
| `SFM-06` | Batches undone, as a share of all batches · **Target:** Watched; above 20% means the suggestions need work | Measuring the benefits | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| Executive summary › Expected benefits | **#:** 1 · **Feature:** Saved suggestions · **Benefit to users:** Cards show at once when the user comes back · **Benefit to the project:** Fewer repeat requests, so lower cost and less of the daily limit used<br>**#:** 2 · **Feature:** Streamline model setting · **Benefit to users:** Faster suggestion cards · **Benefit to the project:** The monthly cap covers more reviews; the stronger model is kept for advice<br>**#:** 3 · **Feature:** Undo a batch · **Benefit to users:** Apply all can be used without worry · **Benefit to the project:** Answers Q-30-3; BR-12 stays easy to trust<br>**#:** 4 · **Feature:** Draft the whole review · **Benefit to users:** One wait instead of five; a review takes minutes · **Benefit to the project:** More reviews finished, so plans really are trimmed<br>**#:** 5 · **Feature:** Real automation · **Benefit to users:** REMIND works; the app spots slow steps by itself · **Benefit to the project:** Closes the BRD 27 gaps and Q-30-2<br>These benefits are estimates. "Measuring the benefits" says how they are measured after release. |
| Measuring the benefits | Measured from the AI usage log and review records, 30 days before and 30 days after release. |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

16 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SF-FR-01` | Save stage suggestions with a fingerprint and show them at once when it matches; Suggest again replaces them (D-32-1) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-02` | Saved suggestions stay applicable without AI, with the reason new ones are missing (§2.1) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-03` | Delete saved suggestions when the review is archived, 90 days after completion, and with the account (D-32-2) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-04` | Streamline suggestions model in AI settings, used for SUGGEST, PICK and DRAFT_ALL (D-32-3) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-05` | Batch apply on the server, one action at a time, stop on failure, record the state before each change (D-32-4) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-06` | Undo a batch, in reverse order, skipping items changed since, within the stage and 24 hours (D-32-5) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-07` | Recent changes list per stage · **Priority:** Should | Functional requirements | Built |
| `SF-FR-08` | Draft all stages in one request, saved per stage, with the stage lock kept and later stages read-only (D-32-7) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-09` | Drop drafted cards about items removed in earlier stages; mark the others (D-32-7) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-10` | Draft all stages offered only when the monthly cap has room (D-32-8) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-11` | REMIND with cadence and day; reminder email line (D-32-9) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-12` | REMIND line on the Today page (D-32-9) · **Priority:** Should | Functional requirements | Built |
| `SF-FR-13` | Cycle-time-doubled candidate, ranked with the others (D-32-10) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-14` | Weekly Streamline nudge in the email and on the Dashboard, with the settings switch (D-32-11) · **Priority:** Should | Functional requirements | Built |
| `SF-FR-15` | Dismissals saved on the server, 90 days or until a different rule; one-time move from the browser (D-32-12) · **Priority:** Must | Functional requirements | Built |
| `SF-FR-16` | No V32 controls in a coach's read-only view (D-32-13) · **Priority:** Must | Functional requirements | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

11 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-32-1` | Every V32 endpoint is user-scoped: another user's review, batch or dismissal answers 404, before AI is checked | 5. Business rules | Built |
| `BR-32-2` | A saved set is shown only when its fingerprint matches the review as it is now (D-32-1); cards about items no longer active are never shown | 5. Business rules | Built |
| `BR-32-3` | A saved card is applied through the same checks as a fresh card (BR-30-3, BR-30-4 and the BRD 27 rules); a card that no longer passes is dropped, with a short message | 5. Business rules | Built |
| `BR-32-4` | A batch holds at most 50 actions. QUESTION cards are never part of a batch (D-30-6) | 5. Business rules | Built |
| `BR-32-5` | Undo works only on the user's own batch, only once, only while its stage is the current stage and less than 24 hours have passed (D-32-5) | 5. Business rules | Built |
| `BR-32-6` | Undo never changes an item whose updated time is later than its `target_updated_at`; it lists it as skipped | 5. Business rules | Built |
| `BR-32-7` | Draft all stages drafts only the current stage and later ones; it never changes the stage order or completes a stage (D-27-3) | 5. Business rules | Built |
| `BR-32-8` | A REMIND reminder is sent only when the user's reminders are on, at most once a day per item, and never for a completed or archived item | 5. Business rules | Built |
| `BR-32-9` | The cycle-time-doubled rule uses only tasks with both a start time and a completed time (D-27-7) | 5. Business rules | Built |
| `BR-32-10` | At most one Streamline nudge a week per user, and at most one every 30 days for the same goal or step (D-32-11) | 5. Business rules | Built |
| `BR-32-11` | A dismissal hides a candidate for 90 days, or until it meets a different rule (D-32-12) | 5. Business rules | Built |

### 6.39 Decision register, V1 to V70 (current system only)

13 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-32-1` | **Saved suggestions.** The last AI suggestions for each review and stage are stored on the server with a **fingerprint** of what the AI was shown (the stage, and each active item's id, title, status and stage answers). If the fingerprint still matches, opening the stage shows the saved cards at once, labelled "Suggested on &lt;date>", with no request. If it does not match, the saved cards are dropped and auto-suggest asks again (D-30-5). **Suggest again** always asks fresh and replaces the saved set. Applied or dismissed cards are removed from the saved set. This **replaces BR-30-7** for stage suggestions only. AI picks, summary advice and chat answers are still not stored | Decisions recorded by this BRD | In force |
| `D-32-2` | Saved suggestions contain only what the AI was already allowed to see (D-30-3): codes, titles, statuses, numbers and source types, never names of people. They are user-scoped, never shown to a coach (D-30-11), deleted when the review is archived or 90 days after it is completed, and deleted with the account | Decisions recorded by this BRD | In force |
| `D-32-3` | **Streamline model setting.** AI settings gain **Streamline suggestions model**, following PB-FR-39. When it is set, it is used for `STREAMLINE_SUGGEST`, `STREAMLINE_PICK` and the new `STREAMLINE_DRAFT_ALL` (D-32-7). Summary advice (`STREAMLINE_ADVICE`) and the page chat keep the main model. Empty means the main model, which is the default until the comparison in Q-32-1 is done. Usage logs and costs record the model actually used, as today | Decisions recorded by this BRD | In force |
| `D-32-4` | **Batch apply on the server.** Apply selected and Apply all are sent as one batch request. The server applies the actions one after another, in the order shown, each through the existing review action and its rules (BR-27-1 to BR-27-12). The first failure stops the run, and the actions already applied stay applied (D-30-6 unchanged). Before each action the server records what it is about to change, so the batch can be undone | Decisions recorded by this BRD | In force |
| `D-32-5` | **Undo a batch.** After a batch, the panel shows "Applied n suggestions. **Undo**". Undo reverses the batch's actions in reverse order: an archived item is restored, an edited title or description goes back, stage answers go back to what they were, a merge is restored and a moved item goes back. Undo is possible until the user completes that stage, or for 24 hours, whichever comes first. An item changed again since the batch is **not** undone; it is listed as "Changed since, left as it is" | Decisions recorded by this BRD | In force |
| `D-32-6` | Undo is offered for batches only. A single card applied on its own keeps the actions it has today (for example the Restore message after a delete). Apply all does **not** ask for confirmation first: the undo is the safety net. This answers Q-30-3 | Decisions recorded by this BRD | In force |
| `D-32-7` | **Draft the whole review.** An open review offers **Draft all stages**, which asks the AI once (`STREAMLINE_DRAFT_ALL`) for suggestions for the current stage and every later stage. The drafts are saved as suggestion sets (D-32-1), one per stage. The **stage order lock stays** (D-27-3): the user approves only the current stage. Later stages show their drafts as a read-only preview. When the user reaches a stage, its drafted cards become that stage's suggestions. Cards about items removed or merged in an earlier stage are dropped by themselves. The other cards stay, marked "Drafted before earlier changes" | Decisions recorded by this BRD | In force |
| `D-32-8` | Draft all stages is **one** request toward the daily limit. Because it costs more than one stage, it is offered only when the monthly cap has room for it (the same estimate as other large requests). If the user stops halfway, the cost is already spent; the drafts stay saved until the review is completed or archived | Decisions recorded by this BRD | In force |
| `D-32-9` | **REMIND really reminds.** Choosing REMIND for an item in stage 5 asks for **how often** (daily, weekly on a weekday, monthly on a day), using the same choices as repeating tasks. On a due day, the item appears as a line in the daily reminder email (FR-77) and on the Today page. If the user's reminders are off, the stage 5 card says "Turn on reminders in Settings for this to reach you" with a link. A reminder stops when the item is completed or archived, or when the user changes its choice | Decisions recorded by this BRD | In force |
| `D-32-10` | **The "cycle time doubled" candidate** (BRD 27 §6.2, Q-30-2). A step is a candidate when at least 3 of its tasks were completed in the last 90 days and at least 3 in the 90 days before that, all with a start time, and the recent median cycle time is at least twice the earlier one. It joins the other rule candidates and their ranking (D-30-4). Tasks without a start time are left out, never guessed (D-27-7) | Decisions recorded by this BRD | In force |
| `D-32-11` | **Weekly Streamline nudge.** On the user's weekly review day, the daily reminder email and the Dashboard show at most **one** nudge for the highest-ranked rule candidate, for example "Step S-014 is taking twice as long as it used to. Streamline it?", with a link that starts the review. The same goal or step is nudged at most once every 30 days. Reminder settings gain **Streamline nudges**, which is on by default when reminders are on (Q-32-3). Nudges use rules only, never AI | Decisions recorded by this BRD | In force |
| `D-32-12` | **Dismissed candidates on the server.** Dismissing a rule candidate or an AI pick stores it for the user, so it stays dismissed on every device. A dismissal lasts 90 days, or until the candidate meets a **different** rule, whichever comes first. Dismissals already kept in the browser are sent to the server the first time the page loads, then removed from the browser | Decisions recorded by this BRD | In force |
| `D-32-13` | A coach viewing a participant's review read-only (D-27-10) sees no V32 controls: no saved suggestions, no drafts, no undo and no nudges | Decisions recorded by this BRD | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 2. The five features › 2.1 Saved suggestions (speed) | - Opening a stage whose saved set still matches shows the cards at once, with the line "Suggested on 25 Nov 2026. **Suggest again**".<br>- When the items have changed since, the old cards are not shown. Auto-suggest asks again, following D-30-5.<br>- Without AI, saved cards that still match are **still shown** and can still be applied, because applying uses no AI. A note says new suggestions are not available and why. |
| 2. The five features › 2.2 Streamline model setting (speed) | - On the AI settings page, under the main model and the plan building model: **Streamline suggestions model**, with the same model list and "Use the main model" as the first choice.<br>- The help text says: "Suggestions are short. A faster model such as Haiku answers sooner and costs less. Advice and chat keep the main model." |
| 2. The five features › 2.3 Undo a batch (ease of use) | - After Apply selected or Apply all: "Applied 5 suggestions. **Undo**", or on a failure "Applied 2 of 5. The rest were not applied. **Undo**".<br>- Undo shows "Undid 5 changes." or "Undid 4 changes. 1 item was changed since and was left as it is: S-014."<br>- The Undo button stays on the stage until the stage is completed or 24 hours pass. Each batch is listed under **Recent changes** on that stage, newest first. |
| 2. The five features › 2.4 Draft the whole review (ease of use) | - On an open review, next to the stage title: **Draft all stages**. While it runs: "Drafting stages 2 to 5…".<br>- When done, a strip shows each stage with its number of drafted cards. The current stage's cards are ready to apply. Later stages open as a read-only preview: "You can apply these when you reach this stage."<br>- Without AI, or when the monthly cap has no room, the button is disabled and says why. |
| 2. The five features › 2.5 Real automation (workflow automation) | - **REMIND**: choosing "Remind me" in stage 5 opens a small form: how often, and which day. The item card then shows "Reminds you every Monday".<br>- **Cycle time doubled**: a new candidate card, "Step S-014: tasks now take 6.5 days, up from 3.0 days. Streamline it?"<br>- **Weekly nudge**: one line in the weekly-day reminder email and one card on the Dashboard, with **Start review** and **Not now** (which dismisses it as in D-32-12).<br>- **Dismissals**: the same Dismiss button as today, now saved on the server. |
| 3. Data model | Migration **V99** (phase 1) holds the suggestion sets and the Streamline model; each later phase adds its own migration.<br>**Table or column:** `streamline_suggestion_sets` · **Detail:** id, user_id, review_id, stage, fingerprint (SHA-256, hex), source (`STAGE` or `DRAFT_ALL`), model, cards (JSON), created_at. One row per review and stage; a new answer replaces it<br>**Table or column:** `streamline_apply_batches` (V100) · **Detail:** id, user_id, review_id, stage, total, applied_count, failed_at_position (null when all applied), error, created_at, undone_at<br>**Table or column:** `streamline_apply_batch_entries` (V100) · **Detail:** id, batch_id, position, action, item_id, before_state (JSON), item_updated_at, target_updated_at, other_updated_at (the merge target): the update times at the end of the batch, used to detect later changes<br>**Table or column:** `streamline_items.remind_cadence`, `remind_day` · **Detail:** The REMIND schedule (D-32-9): `DAILY`, `WEEKLY`, `MONTHLY`, and the weekday or day of the month<br>**Table or column:** `streamline_candidate_dismissals` · **Detail:** id, user_id, anchor_type, anchor_id, rule (the rule code, or `AI_PICK`), dismissed_at<br>**Table or column:** `streamline_nudges` · **Detail:** id, user_id, anchor_type, anchor_id, rule, sent_at; used for the 30-day limit (D-32-11)<br>**Table or column:** `ai_settings.streamline_model` · **Detail:** Null uses the main model (D-32-3)<br>**Table or column:** `app_users.streamline_nudges_enabled` · **Detail:** Default true (D-32-11) |
| 4. API | **Change:** `GET /api/streamline-reviews/{id}/stages/{stage}/suggestions` · **Detail:** The saved set when its fingerprint still matches: `{ cards, createdAt, source, stale: false }`; otherwise `204 No Content`. Uses no AI<br>**Change:** `POST /api/streamline-reviews/{id}/stages/{stage}/suggestions` · **Detail:** Unchanged request; the answer is now also saved (D-32-1)<br>**Change:** `POST /api/streamline-reviews/{id}/draft-all?language=` · **Detail:** `STREAMLINE_DRAFT_ALL` (D-32-7): `{ requestId, stages: [{ stage, cards }] }`; saves one set per stage<br>**Change:** `POST /api/streamline-reviews/{id}/apply-batch` · **Detail:** `{ stage, actions: [...] }`, each action in the same shape as the existing single actions. Answer: `{ batchId, applied, failedAtPosition, error }` (D-32-4)<br>**Change:** `POST /api/streamline-reviews/{id}/batches/{batchId}/undo` · **Detail:** `{ undone, skipped: [{ code, reason }] }` (D-32-5)<br>**Change:** `GET /api/streamline-reviews/{id}/batches?stage=` · **Detail:** Recent batches for the Recent changes list<br>**Change:** `PUT /api/streamline-reviews/{id}/items/{itemId}/automation` · **Detail:** Gains `remindCadence` and `remindDay` when the choice is REMIND<br>**Change:** `POST` / `GET /api/streamline-reviews/candidate-dismissals` · **Detail:** Store or list dismissals (D-32-12); the POST accepts a list, for the one-time move from the browser<br>**Change:** `GET /api/streamline-reviews/candidates` · **Detail:** Gains the `CYCLE_TIME_DOUBLED` rule; leaves out dismissed candidates<br>**Change:** `GET /api/dashboard` · **Detail:** `streamline` gains `nudge` (at most one)<br>**Change:** AI settings and reminder settings · **Detail:** Gain `streamlineModel` and `streamlineNudgesEnabled` |
| 6. Pages and components | - **`StreamlineSuggestionsPanel`**: loads the saved set first; the "Suggested on" line; batch apply through the new endpoint; Undo and Recent changes.<br>- **Review page**: Draft all stages, the stage strip, read-only previews of later stages.<br>- **Stage 5**: the Remind me form and the "Reminds you…" line.<br>- **Streamline list page**: dismissals from the server; the one-time move from the browser; the new candidate.<br>- **Dashboard**: the nudge card.<br>- **AI settings page**: Streamline suggestions model.<br>- **Reminder settings**: Streamline nudges switch.<br>- **Reminder email and Today page**: REMIND lines; the weekly nudge line.<br>- All new text has Khmer drafts (`km-review-v32.csv`). |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

7 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SF-NFR-01` | Opening a stage with a matching saved set shows the cards within 1 second on a normal connection, with no AI request | Non-functional requirements | Built |
| `SF-NFR-02` | No names of people are stored in saved sets or sent to the AI (D-30-3, D-32-2), checked by tests | Non-functional requirements | Built |
| `SF-NFR-03` | A batch of 50 actions and its undo each finish within 5 seconds on the 50-step / 500-task test plan of BRD 27 | Non-functional requirements | Built |
| `SF-NFR-04` | WCAG 2.2 AA: the Undo result is announced; the stage strip and previews are keyboard reachable and named; the Remind me form is labelled | Non-functional requirements | Built |
| `SF-NFR-05` | Khmer drafts for all new text in `km-review-v32.csv`; no clipping at 360px | Non-functional requirements | Built |
| `SF-NFR-06` | Backend tests: fingerprint match and mismatch, ownership, batch stop on failure, undo of each action type, undo skip and time limit, draft-all stage lock, REMIND sending, the doubled rule (including tasks without a start time), the nudge limits, dismissal expiry. Frontend tests: saved cards, Suggest again, Undo, Draft all, Remind me, nudge card, dismissal move | Non-functional requirements | Built |
| `SF-NFR-07` | `mvn verify` (line ≥ 94%, branch ≥ 75%) and the SonarQube gate pass | Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

15 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `SFC-01` | Suggestions shown on stage 2, then the page reopened in a new browser: the same cards show at once, labelled "Suggested on", and no AI request is logged | Acceptance criteria | Built; UAT result not recorded |
| `SFC-02` | After a step's title is edited, reopening stage 2 does not show the old cards; auto-suggest asks again | Acceptance criteria | Built; UAT result not recorded |
| `SFC-03` | With AI consent turned off, matching saved cards still show and can be applied, with a note that new ones are not available | Acceptance criteria | Built; UAT result not recorded |
| `SFC-04` | With Streamline suggestions model set to Haiku 5.5, a stage suggestion is logged with Haiku and summary advice with the main model | Acceptance criteria | Built; UAT result not recorded |
| `SFC-05` | Apply all on 5 cards, one archiving a step and one editing a title, then Undo: the step is restored and the title is back | Acceptance criteria | Built; UAT result not recorded |
| `SFC-06` | A batch is applied, one of its steps is edited by hand, then Undo: that step is listed as changed since and kept; the rest are undone | Acceptance criteria | Built; UAT result not recorded |
| `SFC-07` | After the stage is completed, or after 24 hours, the batch has no Undo | Acceptance criteria | Built; UAT result not recorded |
| `SFC-08` | Draft all stages from stage 1 makes one AI request and shows drafts for stages 1 to 5; stages 2 to 5 cannot be applied until reached; a drafted card about a step deleted in stage 2 is not shown in stage 3 | Acceptance criteria | Built; UAT result not recorded |
| `SFC-09` | With too little room under the monthly cap, Draft all stages is disabled and says why | Acceptance criteria | Built; UAT result not recorded |
| `SFC-10` | An item set to REMIND weekly on Monday appears in Monday's reminder email and on the Today page, and not after it is completed | Acceptance criteria | Built; UAT result not recorded |
| `SFC-11` | A step whose recent median cycle time is twice the earlier one appears as a candidate; tasks without start times are not counted | Acceptance criteria | Built; UAT result not recorded |
| `SFC-12` | On the weekly review day, one nudge shows in the email and on the Dashboard; the same step is not nudged again within 30 days; with Streamline nudges off, none shows | Acceptance criteria | Built; UAT result not recorded |
| `SFC-13` | A candidate dismissed on one device does not show on another; it returns after 90 days, or sooner when it meets a different rule | Acceptance criteria | Built; UAT result not recorded |
| `SFC-14` | A coach viewing a participant's review sees no saved cards, drafts, Undo or nudges | Acceptance criteria | Built; UAT result not recorded |
| `SFC-15` | Builds, tests, the coverage check and the SonarQube gate pass | Acceptance criteria | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Nov 25, 2026 |
| Document control | This is draft 32.0.0. It keeps every requirement in BRD 31.0.0 and the earlier BRDs. It improves the **Streamline review** (BRD 27) and its AI help (BRD 30) in five ways: suggestions are saved and shown again at once, the Streamline AI can use its own model, a batch of applied suggestions can be undone in one click, the AI can draft a whole review in one request, and the automation gaps left by BRD 27 are closed.<br>**Item:** Document · **Value:** Business Requirements Document (BRD) – Streamline speed, ease of use and automation addendum<br>**Item:** Version · **Value:** 32.0.0 – Draft<br>**Item:** Parent documents · **Value:** BRD 27 (Streamline review; D-27-3 stage order, D-27-8 automation, D-27-9 AI suggestions under consent and limits, D-27-10 coach read-only, §6.2 candidates, BR-12 archive not delete), BRD 30 (D-30-1 to D-30-11; BR-30-7 suggestions never stored; Q-30-2 and Q-30-3), BRD 11 (PB-FR-39 a separate model for plan building), BRD 9 (AI consent, daily limit, monthly cap; AI-NFR-04 no names of people to AI), FR-77 (daily reminder email)<br>**Item:** Business owner · **Value:** To be confirmed<br>**Item:** Product owner · **Value:** To be confirmed<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 32.0.0 · **Change:** First draft, from the product owner's request of 25 Nov 2026 to write up all five recommendations for the Streamline AI (speed, ease of use, workflow automation) · **Author:** BA<br>**Version:** 32.0.0 (phase 1 built) · **Change:** Phase 1 implemented, 25 Nov 2026 (migration **V99**: `streamline_suggestion_sets`, `ai_settings.streamline_model`). SF-FR-01 to SF-FR-04. Clarified during build: (1) D-32-1: the fingerprint covers the stage and the **ids and kinds** of the active items only, not titles, statuses or answers. If answers were included, applying one card would change the fingerprint and throw away every other card. Instead, each saved card is checked on its own when read back (BR-32-3) and left out once its item is gone or its change is made (a verdict, answer, decision, simplify, lever or automation already recorded). Questions stay until dismissed. (2) D-32-2: saved sets are deleted as soon as the review is completed or abandoned, not 90 days after completion, because a closed review can no longer use stage suggestions. (3) D-32-3: today Streamline suggestions, picks and advice already use the plan building model when one is set (V15 AH-NFR-02). The new setting overrides that for suggestions and picks only. Empty keeps today's rule (plan building model, else the main model), so advice and chat are unchanged. (4) Each later phase adds its own migration (V100 onwards) instead of one V99 for everything · **Author:** Dev<br>**Version:** 32.0.0 (phase 2 built) · **Change:** Phase 2 implemented, 25 Nov 2026 (migration **V100**: `streamline_apply_batches`, `streamline_apply_batch_entries`). SF-FR-05 to SF-FR-07. `POST /api/streamline-reviews/{id}/apply-batch`, `POST …/batches/{batchId}/undo`, `GET …/batches?stage=`. Clarified during build: (1) The `stage` of Recent changes is optional and defaults to the current stage. (2) A batch where nothing applied leaves no entry and returns `batchId` null. (3) BR-32-6 compares update times taken at the **end** of the batch, so two actions on one item in the same batch do not block each other's undo. A record with no recorded time is treated as changed. (4) Undo restores a deleted or merged item without counting it as "brought back" (D-27-5 counts only Restore). (5) Undo of a repeat stops a rule the batch created (`active = false`, never deleted, BR-12) or puts back the old cadence and next date. A task the daily job already created from that rule stays. (6) A batch must be for the review's current stage. (7) After an undo, the saved suggestions (D-32-1) show the undone cards again · **Author:** Dev<br>**Version:** 32.0.0 (phase 3 built) · **Change:** Phase 3 implemented, 25 Nov 2026 (migration **V101**: `streamline_suggestion_sets.drafted_at_stage`). SF-FR-08 to SF-FR-10. `POST /api/streamline-reviews/{id}/draft-all` (`STREAMLINE_DRAFT_ALL`, uses the Streamline model when set) and `GET …/drafts` (saved drafts for the current and later stages, `preview` for stages not reached, and `canDraftAll` with the reason when it cannot run). Clarified during build: (1) **Phase 1 fix:** the fingerprint now covers all the review's items, archived or not, not only the active ones. A review's items never change after it starts, so applying a delete at stage 2 no longer throws away that stage's other saved cards. Cards about cut items still drop out one by one (BR-32-3). D-32-1's "items added or removed" therefore never drops a set today; it is kept as a safety check. (2) D-32-8: "room in the monthly cap" means at least **US$0.50** left this month (`DRAFT_ALL_RESERVE_USD`), a cautious estimate for one large request. (3) Draft all stages drafts the current stage and the later stages not yet finished. It is offered only while there is a later stage, so not on stage 5. (4) The "Drafted before earlier changes" label shows when a draft was made at an earlier stage than the one it is for. The page words it as "Drafted before you finished the earlier stages" · **Author:** Dev<br>**Version:** 32.0.0 (phase 4 built) · **Change:** Phase 4 implemented, 25 Nov 2026 (migration **V102**: `streamline_items.remind_cadence`/`remind_day`, `app_users.streamline_nudges_enabled`, `streamline_nudges`, `streamline_candidate_dismissals`). SF-FR-11 to SF-FR-15. Clarified during build: (1) D-32-9: the schedule is set through the existing item update (`remindCadence`, `remindDay` on `PUT …/items/{itemId}`), not a separate `…/automation` endpoint. A REMIND chosen without a schedule (for example from an AI card or Apply all) reminds **weekly on Monday** until the user picks another day. Batch undo puts the schedule back too. (2) The Today page lists due reminders whether or not email reminders are on. The email lists them only when reminders are on (BR-32-8). (3) D-32-11: "the user's weekly review day" is the day the weekly review is due (no weekly review in the last 7 days, the existing FR-67 rule), because VMS has no fixed weekly review weekday. The Dashboard is cached for up to 10 minutes, so its nudge card can lag that long. (4) D-32-12: a dismissal hides the candidate for 90 days for **that rule**, so it comes back sooner only if it meets a different rule. An AI pick dismissal is saved with the rule `AI_PICK`. Browser dismissals (kept 30 days before V32) move to the server the first time the candidate list loads, with the candidate's current rule. (5) D-32-10: candidates are weighted by how much slower the step got (ratio × 30), so a step that tripled ranks above one that doubled · **Author:** Dev<br>**Version:** 32.0.0 (phase 5 built) · **Change:** Phase 5 completed, 25 Nov 2026 (no migration). SF-FR-16: a coach's read-only review shows no suggestions panel, Draft all stages, Recent changes, Undo or reminder settings, and every V32 review endpoint answers 404 to a coach (checked with a real cohort). `docs/UAT_V32.md`, the user guide section "Faster Streamline AI (V32)", and `docs/km-review-v32.csv` (42 strings) are complete. All five phases are built; UAT, the Khmer review and open questions Q-32-1 to Q-32-6 remain · **Author:** Dev |
| Implementation phases | Each phase builds the backend and the frontend together.<br>**Phase:** 1 · **Content:** Migration V99; saved suggestions (SF-FR-01 to 03); Streamline suggestions model (SF-FR-04); tests<br>**Phase:** 2 · **Content:** Batch apply and undo, Recent changes (SF-FR-05 to 07); tests<br>**Phase:** 3 · **Content:** Draft all stages (SF-FR-08 to 10); tests<br>**Phase:** 4 · **Content:** REMIND, cycle-time-doubled candidate, weekly nudge, server dismissals (SF-FR-11 to 15); tests<br>**Phase:** 5 · **Content:** Coach view check (SF-FR-16), `km-review-v32.csv`, CHANGELOG, `UAT_V32.md`, user guide section |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-32-1` | Should the Streamline suggestions model default to Haiku 5.5? · **Proposed answer:** Not at first. Compare Haiku and the main model on 20 real reviews during UAT (accepted cards, dropped drafts); default to Haiku only if accepted cards fall by less than 10% | Open questions | Proposed answer; product owner to confirm |
| `Q-32-2` | Is 24 hours the right undo window? · **Proposed answer:** Yes: long enough to notice a mistake, short enough that the before-state is still meaningful. The stage-completed limit stays either way | Open questions | Proposed answer; product owner to confirm |
| `Q-32-3` | Should Streamline nudges be on by default? · **Proposed answer:** Yes, for users who already have reminders on; one a week at most | Open questions | Proposed answer; product owner to confirm |
| `Q-32-4` | Can Draft all stages run from any stage, or only stage 1? · **Proposed answer:** From any stage; it drafts the current stage and later ones | Open questions | Proposed answer; product owner to confirm |
| `Q-32-5` | Is 90 days right for a dismissal? · **Proposed answer:** Yes, matching the 90-day follow-up of BRD 27 | Open questions | Proposed answer; product owner to confirm |
| `Q-32-6` | Should REMIND also send a phone notification? · **Proposed answer:** Not in V32; VMS has no push notifications. Email and the Today page only | Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
