# BRD – Get help assistant: accurate AI suggestions in every step of the Get help flow

Dec 5, 2026

## Document control

This is version 40.0.0, approved and built on 5 Dec 2026. It keeps every requirement in BRD 39.0.0 and the earlier BRDs. It adds a **Get help assistant**
inside the four-step **Get help** dialog on the Obstacles page. In each step the assistant suggests what to fill in,
explains why, and checks the result before anything is saved. The participant always decides: nothing the assistant
suggests is saved until the participant chooses **Use**, edits it, or types their own.

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – AI assistant for the Get help flow |
| Version | 40.0.0 – Draft |
| Parent documents | BRD 39.0.0 (Get help dialog, D-39-1 to D-39-8), BRD 38.0.0 (helpers, D-38-3 at most 10, D-38-10 Match my helpers), BRD 38.12 (helper → partner → message → follow-up), BRD 31.0.0 (accuracy rules, owner check, accuracy metrics), BRD 15 (AI obstacle helpers, OBSTACLE_HELP), BRD 9.0.0 (AI consent, $20 monthly budget, crisis handling, Khmer review), BRD 17.0.0 (D-17-1 obstacles sit on a step or task), CLAUDE.md "AI-like coaching behavior" and page 9 (message structure) |
| Business owner | To be confirmed |
| Product owner | To be confirmed |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer, Data protection reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 40.0.0 | First draft, from the product owner's request of 5 Dec 2026: an AI assistant that helps, suggests and builds every step of the Get help flow, with accuracy | BA |
| 40.0.0 (all phases built) | Approved 5 Dec 2026 with Q-40-1 to Q-40-6 taken as proposed, and built in full. Clarified during build: (1) the REQUEST mode is two modes, `REQUEST_MESSAGE` and `REQUEST_TASK`; (2) outcomes go to `POST /api/v1/ai/get-help/outcomes` and the admin counts to `GET /api/admin/ai/get-help-accuracy` (own counts table, V112), not the plan builder's outcome endpoint; (3) the ask-instead-of-guess rules that need no judgement (fewer than 6 words; no description and no request) answer with fixed questions without calling Claude; (4) GA-R-05 is checked again at **Next** and **Save** only for the facts the assistant flagged, so words the participant types themselves are never blocked; GA-R-07 runs on assistant drafts only; (5) the message is greeted by any part of the partner's name except a title (Dr, Mr, Ms, Khmer titles); (6) Khmer length (GA-R-08) is counted in letters, 150 to 1100, as Khmer has no spaces between words; (7) the follow-up note is shown with **Copy the note** and is not saved, as a message has no follow-up note field; a resource task's suggested hours are shown but not saved, as the task form has no hours field; (8) the rule check (CHECK) runs only while the assistant is on (D-40-4), so with AI off the dialog is exactly BRD 39; (9) the admin page switch key is `GET_HELP`; (10) the 60 evaluation cases were drafted by the BA for the product owner and the Khmer reviewer to correct; the live run (`GetHelpEvalRunTests`) needs a real API key and has not been run yet | Dev |

---

## Executive summary

BRD 39 turned "I'm stuck" into four short steps: **What is blocking you? → Who or what can help? → Ask for help →
When will you follow up?** Today only step 3 has AI (**Draft with AI**, a free-form outreach draft). In the other
steps the participant must work out alone:

- what kind of obstacle this is (nine types), how serious it is, and which step or task it blocks;
- which of their helpers and partners fits, and what kind of helper to add if none does;
- what a clear, respectful request looks like for this person or resource;
- when to follow up.

V40 adds one **Get help assistant** that works inside each step:

| Step | What the assistant does |
| --- | --- |
| 1. What is blocking you? | The participant describes the problem in their own words. The assistant suggests a short title, the obstacle type (with a one-line reason), the severity, and the step or task it sits on. If the description is too vague, it asks up to 3 short questions instead of guessing. |
| 2. Who or what can help? | The assistant ranks the participant's **own** helpers and partners for this obstacle, with a reason for each, and suggests up to 3 **kinds** of new helper when nothing fits (e.g. "a statistician at your university", "an online course on survey design"). |
| 3. Ask for help | For a person or organization: a message in the CLAUDE.md structure (purpose, request, benefit to the partner, expected outcome), with one specific request. For a book, course, tool or other resource: a task to use it, with a realistic due date. Every draft is checked before it is shown. |
| 4. When will you follow up? | A follow-up date with a reason (severity, the task's due date, the kind of helper), and a short follow-up note to send if there is no reply. |
| Before Done | **Check my request**: a short pass/fail list (does the obstacle have a helper, is the request specific, is there a follow-up date…), with a fix for each failure. |

**Accuracy is the core requirement.** The assistant may only use the participant's own records, may only pick from
lists the server gives it, may not invent names, numbers, dates or facts, must ask rather than guess, and every answer
is checked by server rules before the participant sees it. Accuracy is measured with a fixed test set before release
and with counts (never text) after release.

### Expected benefits

- Fewer wrongly typed obstacles, so the right helpers are matched (BRD 38 matching depends on the type).
- More obstacles get a helper and a sent request in one sitting.
- Requests are more specific and more respectful, so partners say yes more often.
- Every request has a follow-up date that fits the deadline it is protecting.

---

## Decisions recorded by this BRD

| ID | Decision |
| --- | --- |
| D-40-1 | One assistant, four step modes and one check: **DESCRIBE** (step 1), **MATCH** (step 2), **REQUEST** (step 3), **FOLLOW_UP** (step 4), **CHECK** (before Done). One backend service, `GetHelpAssistantService`, feature key `GET_HELP_AI`, one endpoint `POST /api/v1/ai/get-help` with a `mode`. |
| D-40-2 | **The participant decides.** Every suggestion is shown as a card with **Use**, **Edit** and **Dismiss**. Nothing is saved by the assistant. The existing saves of BRD 39 (end of step 2, end of step 4, task in step 3) stay the only writes. |
| D-40-3 | **Suggest on request, not automatically.** Each step has a **Suggest** button (and **Suggest again**). The one exception is step 2: when the dialog reaches it with a known obstacle type, the rule-based **Match my helpers** list (no AI, BRD 38) shows at once, and **Rank with AI** is a button. This keeps the shared $20 monthly budget (BRD 9) for real requests. |
| D-40-4 | **Works without AI.** With AI off, no consent, or the budget used up, every step still works exactly as in BRD 39: the type hints, Match my helpers, the message template and the 3-day follow-up. The assistant's buttons then explain why they are unavailable (existing `WhenAiOn` behaviour). |
| D-40-5 | **Grounded only in the participant's own data** (CLAUDE.md rule 13): the obstacle being written, the dream, goal, step and task it sits on (titles, dates, status), the participant's helpers (name, kind, category, details) and partners (name, role, support type, status). Never a partner's email or phone, never journals, never another user's data. The same "name and role only" rule as the outreach draft (AI-NFR-04). |
| D-40-6 | **Pick from lists, never invent records.** Where the answer refers to a step, task, helper or partner, the server sends the allowed IDs and drops any ID Claude returns that is not in that list (the BRD 31 owner check pattern). An answer left empty after this check is shown as "No good match found" with the rule-based fallback. |
| D-40-7 | **Ask instead of guess.** In DESCRIBE and REQUEST, when the participant's text is too short or unclear (rules in section 4), the assistant returns up to 3 questions instead of a suggestion. The participant answers in place and presses **Suggest** again. |
| D-40-8 | **No invented facts.** A message, task or follow-up note may only contain names, numbers, dates and organizations that appear in the context sent to Claude. The server checks this (rule GA-R-05) and removes or flags anything else before the draft is shown. |
| D-40-9 | **Structured answers only.** Every mode returns a fixed JSON shape (section 3). A reply that does not match the shape is retried once and then reported as "AI help is temporarily unavailable", with the fallback. |
| D-40-10 | **Safety and language** stay as today: `AiSafety` crisis detection on everything the participant types (help lines, coach alert, BRD 9), and answers in the participant's language (English or Khmer, `AnswerLanguage`) with one retry if the language is wrong. |
| D-40-11 | **Measured accuracy.** A fixed evaluation set (`get-help-eval`, section 6) must meet the release targets before the feature is switched on. After release, counts only (never text) are kept for each suggestion: shown, used as is, edited, dismissed, and rule failures, visible to admins on the AI accuracy page. |
| D-40-12 | **Draft with AI** in step 3 (BRD 39 GH-FR-08) is replaced by the REQUEST mode, which writes in the same message structure and runs the same checks. The old outreach-draft endpoint stays for the Communication page. |

---

## 1. Fit analysis

| Need | Already there | V40 |
| --- | --- | --- |
| Four-step Get help dialog | `GetHelpDialog.tsx` (BRD 39) | Assistant cards added inside each step |
| Classify an obstacle | `ObstacleHelpService` mode `CLASSIFY` (BRD 15) | Reused as the base of DESCRIBE; adds title, severity and placement |
| Rule-based helper match | `GET /obstacles/helper-matches` (BRD 38, D-38-10) | Kept as the instant list and the fallback; MATCH ranks it with reasons |
| Suggest helpers and risks for a dream | `AiHelpersService` (BRD 31) | Its kind-to-type mapping reused for new-helper ideas |
| Outreach draft | `POST /ai/outreach-draft` (`AiDailyService`) | REQUEST replaces it inside Get help (D-40-12) |
| Owner / ID check | `AiOwnerRule`, BRD 31 owner check | Same pattern for step, task, helper and partner IDs (D-40-6) |
| Rule check before save | `PlanRuleService` R-01..R-08 (BRD 31) | New rules GA-R-01..GA-R-10 for this flow (section 4) |
| AI consent, budget, usage log | `AiAccessService`, `AiBudgetWatch`, `AiUsage` (BRD 9) | Feature key `GET_HELP_AI` |
| Accept / edit / dismiss outcome | `AiPlanFeedbackService`, `POST /ai-plan/requests/{id}/outcome` | Reused for every suggestion card |
| Accuracy counts | `PlanAccuracyService`, `/api/admin/ai/plan-accuracy` (BRD 31) | Extended with Get help rows |
| Evaluation sets | `plan-builder-eval`, `page-assistant-eval` (test resources) | New `get-help-eval` |

---

## 2. What the participant sees

### Step 1 – What is blocking you?

- A box **"Describe what is stopping you, in your own words"** above the existing fields, with **Suggest**.
- The answer card shows: suggested **title**, **type** with its one-line reason ("Skill – you know what to do but
  have not done it before"), **severity** with a reason, and **where it sits** (step, and task if one fits). **Use all**
  fills the four fields; each field can also be used on its own.
- If the description is too vague, the card shows up to 3 questions with answer boxes and **Suggest again**.
- Opened from a Blocked task (BRD 39 D-39-2), the description box starts with the task's blocker reason.

### Step 2 – Who or what can help?

- The rule-based **Match my helpers** list appears at once, as today.
- **Rank with AI** re-orders the list and adds a one-line reason under each helper or partner ("Has reviewed survey
  designs before – details mention SPSS"). Items the assistant considers a poor fit are not hidden; they move down
  with "Less likely to help with this".
- If fewer than 2 good matches exist, an **Ideas for a new helper** card shows up to 3 kinds of helper (kind, a
  generic description, why it fits). **Add this** opens the existing one-line **Add a new helper** form, pre-filled; the
  participant types the real name. The assistant never invents a real person's or organization's name.
- The 10-helper limit (D-38-3) still applies.

### Step 3 – Ask for help

- For a helper with a partner: **Suggest a message** fills subject and body in the CLAUDE.md structure. A small
  panel shows the parts it used (purpose, the one request, benefit to the partner, expected outcome) so the
  participant can see what each sentence is for. Any warning from the checks (e.g. "The request asks for two
  things – consider keeping one") is shown above the message.
- For any other helper: **Suggest a task** fills the task title, a due date and an estimate (hours), with the reason
  for the date. The participant can change everything before **Add a task to use it**.
- **Next helper** works as in BRD 39; each helper gets its own suggestion.

### Step 4 – When will you follow up?

- **Suggest a date** proposes a follow-up date and the reason ("High severity and the task is due on 12 Dec, so
  follow up in 2 days, on 8 Dec").
- **Follow-up note**: a two- or three-line polite reminder to send if there is no reply, saved into the message's
  follow-up note.

### Before Done – Check my request

- A pass/fail list of the rules in section 4. Must rules block **Save** until fixed; Should rules need a tick ("Keep
  as is"). Each failure has a **Fix** link that takes the participant to the step and field.

---

## 3. The assistant's answers (structured)

All modes return JSON; the server validates the shape, the IDs and the rules before returning it to the browser.

| Mode | Input (besides context, D-40-5) | Output |
| --- | --- | --- |
| DESCRIBE | Free text (max 2000 characters); answers to earlier questions | Either `questions[]` (max 3), or `title` (max 80), `type` (one of the 9), `typeReason`, `severity` (LOW–CRITICAL), `severityReason`, `stepId`, `taskId` (optional), `placementReason` |
| MATCH | The obstacle (from step 1); the candidate list: helpers and partners with IDs | `ranked[]` of `{ helperId or partnerId, fit: GOOD / POSSIBLE / POOR, reason }`; `newHelperIdeas[]` (max 3) of `{ kind, description, reason }` |
| REQUEST (message) | The obstacle; the chosen helper and its partner (name, role, support type); the dream, goal and step titles | `subject`, `purpose`, `request`, `benefitToPartner`, `expectedOutcome`, `body`; or `questions[]` |
| REQUEST (task) | The obstacle; the chosen helper (kind, name, details, link); the step's dates | `title`, `dueDate`, `estimatedHours`, `dateReason` |
| FOLLOW_UP | The obstacle's severity; the task or step due date; the helper kind; message status | `followUpDate`, `dateReason`, `followUpNote` |
| CHECK | The whole flow state | Rule results only (no Claude call: CHECK is rule-based, section 4) |

---

## 4. Accuracy rules

Rules are code (no AI), run on every assistant answer and again in CHECK. **Must** removes or blocks; **Should** warns.

| ID | Level | Rule |
| --- | --- | --- |
| GA-R-01 | Must | Every `stepId`, `taskId`, `helperId` and `partnerId` belongs to the participant and was in the list sent (D-40-6). Others are dropped. |
| GA-R-02 | Must | `type` is one of the 9 obstacle types; `severity`, `fit` and `kind` are valid values. |
| GA-R-03 | Must | Dates: `dueDate` and `followUpDate` are today or later, and not after the dream's target date. |
| GA-R-04 | Should | `followUpDate` is no later than the blocked task's (or step's) due date; `dueDate` of a resource task is no later than its step's target date. |
| GA-R-05 | Must | No invented facts: every person or organization name, number, date and link in a message, task or note appears in the context sent (D-40-8). A name or number not found is removed and the participant is told. |
| GA-R-06 | Must | The message has exactly one specific request (a clear ask with a size: "30 minutes", "one review", "a reply by…"). Two or more asks give a Should warning; none gives a Must failure. |
| GA-R-07 | Should | The message names a benefit to the partner and an expected outcome (CLAUDE.md page 9). |
| GA-R-08 | Should | Tone: no demanding words ("must", "urgent", "immediately", "ASAP" and the Khmer equivalents on the reviewed list); body between 60 and 180 words. |
| GA-R-09 | Must | The message greets the partner by the name on record and contains no email address or phone number. |
| GA-R-10 | Must (CHECK) | Before Done: the obstacle has a title, type and placement (BRD 17); at least one helper; every person helper has a message or was skipped on purpose; every message has a follow-up date. |

**Ask-instead-of-guess rules (D-40-7):** DESCRIBE returns questions when the description has fewer than 6 words, or
names no action or outcome, or fits two types equally well. REQUEST returns questions when the obstacle has no
description and the participant has not said what help they need.

---

## 5. Prompting and privacy

- One system prompt per mode, built from `CoachingGuidelines` and the CLAUDE.md coaching rules: short, respectful,
  plain English or Khmer, no jargon, never demanding.
- The prompt states the allowed IDs, the allowed values and the JSON shape; it tells Claude to return questions
  when unsure and never to make up names, numbers or dates.
- Context is limited to D-40-5. Text the participant marks private (e.g. the obstacle's private reaction note, BRD 15
  AH-FR-40) is never sent.
- The model is the one chosen on the AI settings page (default Claude Opus 5.5, with the existing fallback). The API
  key stays in the backend.
- Each call is logged in `ai_usage_log` as `GET_HELP_AI` with the mode, tokens and cost; never the text.

---

## 6. Measuring accuracy

### Before release: the evaluation set

A fixed set `backend/src/test/resources/get-help-eval/` of at least **60 cases** (40 English, 20 Khmer), written and
labelled by the product owner and the Khmer reviewer. Each case has a small plan, helpers and partners, the
participant's text, and the expected answer (type, severity, placement, the helpers a coach would pick, and what the
message must and must not contain).

| Measure | Release target |
| --- | --- |
| Obstacle type matches the label (DESCRIBE) | ≥ 90% |
| Placement (step) matches the label | ≥ 85% |
| Vague cases answered with questions, not a guess | ≥ 90% |
| A labelled "good" helper is in the top 3 (MATCH) | ≥ 90% |
| IDs outside the allowed list reaching the participant | 0 (GA-R-01) |
| Invented names, numbers or dates reaching the participant | 0 (GA-R-05) |
| Messages passing all Must rules on the first answer | ≥ 95% |
| Answers in the wrong language after one retry | 0 |
| Khmer reviewer rates messages "respectful and clear" | ≥ 90% of the Khmer cases |

The set runs as `GetHelpEvalSetTests` (shape and labels, always in CI) and `GetHelpEvalRunTests` (calls Claude; run by
hand before release with a real key, like the existing eval run tests).

### After release: counts only

- Per mode: suggestions shown, **used as is**, **edited then used**, **dismissed**, questions asked.
- Per rule: how often it failed and how often the participant fixed it.
- Shown on the admin AI accuracy page next to the BRD 31 plan metrics. No text is stored.

---

## 7. Data, API and permissions

| Item | Change |
| --- | --- |
| `POST /api/v1/ai/get-help` | New. Body: `mode`, the flow state needed for that mode, `language`. Returns the mode's answer (section 3) with a `requestId` for the outcome call and the rule results. Participant role only; own data only; 404 for another user's obstacle, step, task, helper or partner. |
| `POST /api/v1/ai-plan/requests/{id}/outcome` | Existing; records Used / Edited / Dismissed for each card. |
| `GET /api/admin/ai/plan-accuracy` | Existing; adds the Get help counts. |
| Migration V112 | `get_help_ai_events` (user, mode, rule, outcome, created at; counts only, no text). |
| AI settings | `GET_HELP_AI` appears in the per-page AI switches (BRD 15 AH-FR-57), on by default when AI is on. |

---

## Functional requirements

| ID | Requirement |
| --- | --- |
| GA-FR-01 | Step 1 has a description box and **Suggest**; the answer fills title, type, severity and placement through **Use all** or field by field. |
| GA-FR-02 | DESCRIBE returns up to 3 questions instead of a suggestion when the ask-instead-of-guess rules apply; answering them and pressing **Suggest again** sends the answers. |
| GA-FR-03 | Opened from a Blocked task, the description starts with the blocker reason and the suggested placement defaults to that task. |
| GA-FR-04 | Step 2 shows the rule-based matches at once; **Rank with AI** re-orders them with a reason for each and marks poor fits without hiding them. |
| GA-FR-05 | With fewer than 2 good matches, step 2 shows up to 3 new-helper ideas (kind, description, reason); **Add this** pre-fills the Add a new helper form without a name. |
| GA-FR-06 | Step 3 **Suggest a message** fills subject and body and shows the purpose, request, benefit and expected outcome used; rule warnings show above the message. |
| GA-FR-07 | Step 3 **Suggest a task** fills title, due date and estimate with the reason for the date. |
| GA-FR-08 | Step 4 **Suggest a date** proposes a follow-up date with a reason and a follow-up note. |
| GA-FR-09 | **Check my request** lists the rule results; Must failures block Save, Should failures need a tick; each failure links to its step and field. |
| GA-FR-10 | Every suggestion card has Use, Edit and Dismiss; the choice is recorded as an outcome. |
| GA-FR-11 | With AI unavailable (off, no consent, budget used, page switch off), every step works as in BRD 39 and the assistant buttons say why they are unavailable. |
| GA-FR-12 | A crisis message in any text box shows the help lines and alerts the coach, as everywhere else (BRD 9). |
| GA-FR-13 | Answers come in the participant's language; Khmer answers use the reviewed Khmer wording for types, kinds and statuses. |

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| GA-NFR-01 | An answer appears within 8 seconds for 95% of calls; a spinner says "The Dream Coach is thinking…"; the step stays usable while waiting. |
| GA-NFR-02 | At most 4 Claude calls per mode per obstacle per day per participant (Suggest again included); a friendly message after that. |
| GA-NFR-03 | Own data only (CLAUDE.md rule 13); no email, phone, journal or private note in any prompt; the access-control sweep test covers the new endpoint. |
| GA-NFR-04 | No answer text is stored on the server; only counts (section 6). |
| GA-NFR-05 | Accessible: suggestion cards are announced to screen readers, all buttons work by keyboard, works from 360px phones. |
| GA-NFR-06 | Every new string has a Khmer entry; Khmer review before release. |
| GA-NFR-07 | Backend tests for every rule GA-R-01 to GA-R-10, the ID drop, the shape retry, the fallback, the call limit and access control; frontend tests for every card, Use / Edit / Dismiss, questions, the check and the AI-off state. Coverage gate (≥ 94%) and the Sonar new-code gate stay met. |

---

## Implementation phases

| Phase | Scope | Done when |
| --- | --- | --- |
| 1 | `GetHelpAssistantService`, endpoint, V112, rules GA-R-01 to GA-R-03, DESCRIBE and MATCH; step 1 and step 2 cards | GA-FR-01 to 05, 10, 11 tests pass |
| 2 | REQUEST (message and task) and FOLLOW_UP; rules GA-R-04 to GA-R-09; Draft with AI replaced | GA-FR-06 to 08, 12, 13 tests pass |
| 3 | CHECK and GA-R-10; outcome counts on the admin accuracy page; `get-help-eval` set and run tests; Khmer; user guide | Evaluation targets met, all tests pass, build green, docs updated |

## Acceptance criteria

1. A participant types "I don't know how to analyse my survey data and my supervisor is away" and gets type
   **Knowledge** or **Skill** with a reason, a title, a severity and the right step, then uses them with one click.
2. Typing only "stuck" gives questions, not a guess.
3. Step 2 ranks the participant's own helpers with reasons and never shows a helper or partner that is not theirs.
4. With no fitting helper, the ideas describe kinds of helper and contain no invented names.
5. The suggested message greets the partner by name, makes one specific request, states a benefit and an outcome,
   and contains no fact that is not in the participant's records.
6. A resource helper gets a task with a due date no later than its step's target date.
7. The suggested follow-up date is before the blocked task's due date when there is time.
8. **Check my request** blocks Done when a person helper has no message and was not skipped.
9. With AI switched off, the flow works exactly as in BRD 39.
10. The evaluation set meets every release target in section 6.

## Measuring the benefits

- Share of suggestions used as is or edited (target ≥ 60% after 4 weeks).
- Share of Get help flows that end with a Sent message (before vs 4 weeks after).
- Share of obstacles whose type was changed later by the participant (lower is better).
- Partner reply rate (messages moved to Replied) for assistant-written vs other messages.

## Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-40-1 | Should step 2's **Rank with AI** run automatically when the step opens? | No, a button (D-40-3), to protect the shared budget; revisit after measuring use. |
| Q-40-2 | May the partner's name and role be sent to Claude for the message? | Yes, name and role only, as the outreach draft already does (AI-NFR-04); never email or phone. |
| Q-40-3 | Call limit of 4 per mode per obstacle per day: right? | Yes for release; adjust from the usage counts. |
| Q-40-4 | Who writes and labels the 60 evaluation cases? | Product owner (English) and Khmer reviewer (Khmer), with BA support. |
| Q-40-5 | Should the follow-up note also create a reminder on the Dashboard? | Not in V40; the follow-up date already shows in Communication. |
| Q-40-6 | Keep **Draft with AI** as a separate button in step 3? | No, replaced by **Suggest a message** (D-40-12). |

## Sign-off

| Role | Name | Date |
| --- | --- | --- |
| Sponsor | | |
| Product owner | | |
| Design reviewer | | |
| Khmer reviewer | | |
| Data protection reviewer | | |
