# BRD detail – V28: Blocker analysis in the Vision Map plan assistant

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V28 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Executive summary | The Vision Map plan assistant helps a user **build** a dream's plan: it suggests goals, steps, tasks and resources, and "Check my plan" lists missing owners, dates and resources. It does not help the user see **what is stuck**.<br>The information is already in VMS, but scattered:<br>- A task can be **Blocked** (with a required blocker reason, BR-6) or **Waiting**. So can a step.<br>- A step can record a **gap** (missing knowledge, a skill or money, BRD 17), and the plan check flags a gap with no helper (BL-FR-22).<br>- **Obstacles** can be linked to a step or task (D-17-1), and **partners** to a goal, step or task.<br>- Since V27 the **status history** gives the days a task has spent Blocked or Waiting (D-27-7).<br>- A stuck task can be **broken into smaller tasks** (BL-FR-24 to BL-FR-29).<br>Nothing brings these together for one dream, answers "what should I unblock first?", or explains why a blocker matters. V28 adds **Analyse blockers** to the plan assistant. It lists every blocker in the dream, ranked by impact (how stuck it is, how important, how much later work waits on it, how close the goal date is), shows what each one is missing and who could help, and links to the existing actions: break it down, record an obstacle, find a helper, or edit it. The rule-based analysis always works; AI, when available, adds a root cause, a first move and the kind of helper to ask for each blocker, plus what the blockers have in common.<br>Nothing is saved by the analysis itself.<br>The analysis alone only **explains** blocks the user has already recorded. V28 therefore also lets the assistant **define** them:<br>- **Mark as blocked** (option 1): from the assistant, the user picks a step (and optionally one of its tasks), says what is missing (knowledge, skill, time, money, decision, partner, motivation, system, other) and why. VMS saves the Blocked status through the normal rules and records an obstacle on that item, so the block shows everywhere blocks already show: the map, the Tasks board, the Obstacles page and the analysis.<br>- **Possibly blocked** (option 2): the analysis also lists work that looks stuck but is not marked: overdue with no recent change, in progress for weeks with little progress, a step whose resources say something is missing, or a step that keeps slipping. With AI, Claude adds hidden blockers it reads in the plan. Each one can be confirmed with **Mark as blocked** (pre-filled) or dismissed with **Not blocked**. Nothing is marked without the user's approval. |

## 2. Project Background

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 1. Fit analysis: what VMS has today | **Need:** See what is stuck in one dream · **What exists today:** Tasks Board highlights Blocked tasks across all dreams; Vision Map shows status badges · **Gap:** No single list for one dream; Waiting and step-level blocks are easy to miss<br>**Need:** Know what to unblock first · **What exists today:** Obstacle priority (AH-FR-41) ranks open obstacles · **Gap:** Blocked tasks with no obstacle are not ranked; nothing weighs how much later work waits on a blocker<br>**Need:** Know how long it has been stuck · **What exists today:** Status history and blocked days (D-27-7), used only inside a Streamline review · **Gap:** Not shown where the user plans<br>**Need:** Know what is missing and who can help · **What exists today:** Gap kind on steps; obstacle types; partner-type mapping on the Partners page · **Gap:** Not connected to the blocked task on the map<br>**Need:** Act on a blocker · **What exists today:** Break down (BL-FR-24), obstacle form (BL-FR-28), partner form · **Gap:** The user has to find each one<br>**Need:** Understand why · **What exists today:** Obstacle helper (V15) works on one obstacle at a time · **Gap:** No view across a dream's blockers |
| 6. Coaching prompts (original wording) | **Where:** Possibly blocked heading · **Text:** "These look stuck but are not marked. Mark the real blocks so you can get help for them."<br>**Where:** Mark as blocked dialog · **Text:** "What is missing?" · "Why is it blocked?"<br>**Where:** Above the cards · **Text:** "Biggest impact first. Clear the top one to free the most work."<br>**Where:** Blocked step with no reason · **Text:** "No reason written yet. Say what is missing so you can find the right help."<br>**Where:** AI off · **Text:** "Showing the built-in analysis only. Turn on AI for root causes and first moves."<br>**Where:** AI instruction · **Text:** Act as a calm, practical coach; name what is really missing, a root cause without blame, one first move that could start within a day, and the kind of helper as a role; build on what the participant wrote; do not invent blockers |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

17 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BA-FR-01` | Analyse blockers button in the Vision Map plan assistant, available without AI · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-02` | Find Blocked and Waiting tasks and steps, and steps with a gap that needs a helper (D-28-2) · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-03` | For each blocker: days stuck, times blocked, later steps held up, goal date at risk, overdue, reason · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-04` | What is missing and who can help, from obstacles and gap kind (D-28-6, D-28-7) · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-05` | Rank by impact (§3.2); list at most 15; summary counts for the whole dream · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-06` | Actions: break down (tasks), record or open obstacle, find a helper, edit (D-28-5) · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-07` | AI root cause, first move and helper per blocker, and the shared pattern, under consent, limits and the session limit (D-28-3) · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-08` | AI obstacle type only when the rules found none, labelled "AI guess" · **Priority:** Should · **Status:** Built | Functional requirements | Built |
| `BA-FR-09` | Rate the AI answer (PB-FR-34); the new feature appears in plan metrics · **Priority:** Should · **Status:** Built | Functional requirements | Built |
| `BA-FR-10` | Empty state when nothing is stuck · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-11` | Mark as blocked from the assistant for a chosen step or one of its tasks (D-28-9, §2.4) · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-12` | Mark as blocked saves Blocked with the reason, the step gap kind when empty, and an open obstacle (reused if one exists), in one transaction (BR-28-8, BR-28-9) · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-13` | After marking, the map data reloads and the analysis re-runs · **Priority:** Should · **Status:** Built | Functional requirements | Built |
| `BA-FR-14` | Possibly blocked: rule signals (§3.3), at most 10, never marked automatically · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-15` | Possibly blocked: AI adds up to 5 hidden blockers and suggests a missing type and reason for the rule signals, under D-28-3 · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-16` | Each possibly-blocked card offers Mark as blocked (pre-filled) and Not blocked (D-28-11) · **Priority:** Must · **Status:** Built | Functional requirements | Built |
| `BA-FR-17` | The analysis runs AI whenever the dream has blockers, possibly-blocked items or other open work to check, even if nothing is marked blocked yet; only a dream with no open work skips AI · **Priority:** Should · **Status:** Built | Functional requirements | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

10 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-28-1` | The analysis reads only the signed-in user's records. Another user's dream answers 404 | 4. Business rules | Built |
| `BR-28-2` | The rule half always answers, whether or not AI is enabled, consented, within limits, or available | 4. Business rules | Built |
| `BR-28-3` | At most 15 blockers are listed; the summary counts cover the whole dream | 4. Business rules | Built |
| `BR-28-4` | At most the top 8 blockers are sent to AI (Q-28-4). The request contains the dream description the plan builders already use and the blocker lines; never partner names or contact details | 4. Business rules | Built |
| `BR-28-5` | AI answers are matched to blockers by their key (TASK-id or STEP-id). Any answer for a key not in the list is dropped. An AI obstacle type is used only when the rules found none, and only when it is a valid type | 4. Business rules | Built |
| `BR-28-6` | The analysis saves nothing. Every action goes through the existing page or dialog and its rules (BR-6, BL-FR-24 to BL-FR-29, D-17-1) | 4. Business rules | Built |
| `BR-28-8` | Mark as blocked needs an open (not archived, not Completed) task or step of the signed-in user, an obstacle type and a reason; otherwise it answers 400 (bad request) or 404 (not the user's). It saves everything or nothing | 4. Business rules | Built |
| `BR-28-9` | Mark as blocked records at most one open obstacle per item: when an open or in-progress obstacle is already on the task or step, it is reused, not duplicated | 4. Business rules | Built |
| `BR-28-10` | Possibly-blocked items are suggestions; the analysis never changes their status (D-28-10). At most 10 are listed | 4. Business rules | Built |
| `BR-28-7` | AI text is limited in length (root cause and first move 300 characters, helper 200, pattern 400) | 4. Business rules | Built |

### 6.39 Decision register, V1 to V70 (current system only)

11 items; version state: Built.


| ID | Decision (as written in the source) | Source section | Current status |
|---|---|---|---|
| `D-28-1` | The analysis lives in the **existing plan assistant card** on the Vision Map page, next to "Check my plan", not on a new page. It covers the **dream shown** on the map | Decisions recorded by this BRD | In force |
| `D-28-2` | A **blocker** is one of three kinds: a task or step with status **Blocked**; a task or step with status **Waiting**; or a step with a **gap that needs a helper** (the BL-FR-22 rule, reused unchanged). Overdue work that is not Blocked or Waiting is not a blocker here; "Check my plan" already lists it | Decisions recorded by this BRD | In force |
| `D-28-3` | The analysis has a **rule half and an AI half**, like the plan check (AI-FR-09). The rule half always runs and needs no AI or consent. The AI half runs only under the usual V9 rules (consent, daily limit, monthly cap) and the plan session limit (PB-NFR-03); when it cannot run, the rule half is shown with a note | Decisions recorded by this BRD | In force |
| `D-28-4` | Blockers are **ranked by an impact score** (§3.2), biggest first. The score is shown only as the order, never as a number | Decisions recorded by this BRD | In force |
| `D-28-5` | The analysis itself **never saves or changes anything**. Each action opens an existing page or dialog that has its own checks: the break-down dialog (BL-FR-24), the obstacle form pre-filled with the task and reason (BL-FR-28), the partner form pre-filled with the goal and support type, or the item's edit form on the map | Decisions recorded by this BRD | In force |
| `D-28-6` | The "who can help" suggestion uses the **existing obstacle-type to partner-type mapping** (Knowledge → Mentor or expert, Skill → Technical expert or trainer, Time → Delegate or assistant, Money → Financial partner or sponsor, Motivation → Accountability partner, Decision → Advisor). AI may name a role; it never names a person (AI-NFR-04) | Decisions recorded by this BRD | In force |
| `D-28-7` | What is missing (the obstacle type) comes first from an **open obstacle** on the task, then on its step, then from the step's **gap kind**. Only when none exists may AI suggest a type, and it is labelled **"AI guess"** | Decisions recorded by this BRD | In force |
| `D-28-9` | **Mark as blocked** (option 1) is an explicit user action, available in the assistant for any open step or task of the dream, and from every possibly-blocked card. It needs **what is missing** (an obstacle type) and **a reason** (required, BR-6) and takes a severity (default Medium). In one transaction, VMS: sets a task to **Blocked** with the reason as its blocker reason, or a step to **Blocked**; gives a step that has no gap kind the chosen type as its gap kind; and records an **open obstacle** on that task or step (D-17-1) with the reason as its title, unless an open obstacle is already on it, which is then reused. All normal rules apply (status history, blocked count, progress roll-up) | Decisions recorded by this BRD | In force |
| `D-28-10` | **Possibly blocked** (option 2) are open tasks and steps that are not Blocked, Waiting, Paused or Completed but match a rule signal (§3.3), or that AI reads as blocked. They are shown as suggestions only; nothing is marked until the user confirms with Mark as blocked | Decisions recorded by this BRD | In force |
| `D-28-11` | **Not blocked** hides a possibly-blocked item for the rest of the current view; it is not stored, so the item may appear again the next time the user runs the analysis (Q-28-6) | Decisions recorded by this BRD | In force |
| `D-28-8` | Only the participant's own records are read (BR-13, BR-14). Coaches and admins do not see the analysis; it is computed on request and not stored | Decisions recorded by this BRD | In force |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 2. The blocker analysis › 2.1 Where it starts | The plan assistant card on the Vision Map (`/vision-map`, `/dreams/:id`) gains an **Analyse blockers** button beside "Check my plan". It is always enabled, also without AI consent. |
| 2. The blocker analysis › 2.2 What it shows | (Possibly blocked and Mark as blocked are described in §2.3 and §2.4.)<br>1. **Summary chips**: number blocked, number waiting, number of steps that need a helper, and number of later steps held up.<br>2. **What these blockers have in common** (AI only, when several share a cause).<br>3. **One card per blocker**, biggest impact first, at most 15:<br>- rank, kind (Blocked / Waiting / Needs a helper), High or Critical priority, task or step code and title;<br>- where it sits: goal › step;<br>- facts: days stuck, times blocked (when more than once), later steps held up, "Goal date at risk", "Overdue";<br>- what blocks it: the blocker reason, or the linked obstacle's title;<br>- what is missing and who can help (D-28-6, D-28-7);<br>- AI suggestion (when available): likely root cause, first move, who to ask;<br>- actions: **Break into smaller tasks** (tasks only), **Record as an obstacle** or **Open the obstacle**, **Find a helper** (only when no helper is linked), **Edit**.<br>4. When nothing is stuck: "Nothing is blocked or waiting in this dream. Keep going."<br>5. A thumbs up or down rating when the AI half ran (PB-FR-34).<br>6. **Possibly blocked** (§2.3), after the blocker cards. |
| 2. The blocker analysis › 2.3 Possibly blocked | A section titled **Possibly blocked**, at most 10 cards, each showing the item (goal › step › task), why it may be blocked (the signal and its evidence, for example "Overdue 9 days, no change for 12 days"), and, when AI ran, a suggested missing type and reason labelled as an AI suggestion. Actions: **Mark as blocked** (opens §2.4 pre-filled) and **Not blocked** (D-28-11). When there is nothing to suggest, the section is not shown. |
| 2. The blocker analysis › 2.4 Mark as blocked | - **From the assistant:** once a goal and step are chosen in the plan assistant, a task picker ("Whole step" or one of the step's open tasks) and a **Mark as blocked** button appear.<br>- **From a possibly-blocked card:** the same dialog, pre-filled with the suggested type and reason.<br>- **The dialog:** what is missing (required), why it is blocked (required, at most 1,000 characters), severity (default Medium), and the "who can help" role for the chosen type (D-28-6). Saving shows "Marked as blocked" and re-runs the analysis, so the item moves from Possibly blocked into the ranked blockers. |
| 3. Data and calculations › 3.1 Data | No new tables and no migration. The analysis reads existing data: goals, steps, tasks, obstacles, partners and the task status history (V94). One repository query is added: whether a partner is linked to a task. Mark as blocked writes only existing fields: task status and blocker reason, step status and gap kind, and a new obstacle row. |
| 3. Data and calculations › 3.2 Calculations | **Item:** Scope · **Rule:** Goals of the dream that are not Completed or archived; their steps that are not Completed or archived; those steps' tasks that are not archived<br>**Item:** Days stuck · **Rule:** For a Blocked task, the total time it has spent Blocked; for a Waiting task, the total time Waiting (from the status history, open interval to now). Steps have no status history, so no days are shown for steps (Q-28-1)<br>**Item:** Times blocked · **Rule:** The task's existing `blockedCount` (BL-FR-28)<br>**Item:** Later steps held up · **Rule:** Unfinished steps in the same goal with a higher sequence number. Steps without a sequence number are not counted (Q-28-2). The summary counts each held-up step once<br>**Item:** Goal date at risk · **Rule:** The goal has a target date no more than 14 days away, or already past<br>**Item:** Overdue · **Rule:** Due date (task) or target date (step) before today (BR-9)<br>**Item:** Helper in place · **Rule:** An open obstacle on the item or its step, or a partner linked to the task or its step<br>**Item:** Impact score · **Rule:** Kind (Blocked 6, Waiting 3, gap 2) + 2 × priority (Critical 4, High 3, Medium 2, Low 1) + 2 × later steps held up (at most 5) + 4 if the goal date is at risk + 3 if overdue + 1 per 5 days stuck (at most 6) + 1 per repeat block (at most 3) + 2 if no help is in place. Ties: lower id first (Q-28-3) |
| 3. Data and calculations › 3.3 Possibly-blocked signals | **Signal:** Overdue, no change · **Rule (open task or step, not Blocked, Waiting, Paused or Completed):** A task at least 3 days past its due date that has not been changed for at least 7 days<br>**Signal:** Stalled · **Rule (open task or step, not Blocked, Waiting, Paused or Completed):** A task In progress for at least 21 days (from its start time) with progress under 50%<br>**Signal:** Something missing · **Rule (open task or step, not Blocked, Waiting, Paused or Completed):** A step whose resources text says something is still missing or needed (for example "need", "missing", "don't have", "waiting for", "no budget"; the Khmer words for need and lack)<br>**Signal:** Keeps slipping · **Rule (open task or step, not Blocked, Waiting, Paused or Completed):** A step overdue again after being moved at least once (the AI-FR-11 rule)<br>**Signal:** AI · **Rule (open task or step, not Blocked, Waiting, Paused or Completed):** With AI, up to 5 more items Claude reads as blocked, with a reason and a missing type; only ids of the dream's open items are kept<br>An item matching several signals appears once, with the strongest signal (keeps slipping, then overdue no change, then stalled, then something missing). Steps that are already a blocker (for example a gap that needs a helper) are not repeated here. |
| 5. Pages and components | - **Vision Map plan assistant** (`AiPlanAssistant`): the Analyse blockers button and the result panel.<br>- **Blocker analysis panel** (`BlockerAnalysisResult`): summary chips, pattern, blocker cards, possibly-blocked cards and actions.<br>- **Mark as blocked dialog** (`MarkBlockedDialog`): missing type, reason, severity and the who-can-help role. Reuses the break-down dialog (`BreakDownDialog`), the obstacle form's `create=obstacle&taskId&stepId&title` link, the partner form's `create=partner&relatedGoalId&supportType` link, and the map's `?edit=task-id` / `?edit=step-id` link.<br>- All new text has Khmer drafts (`km-review-v28.csv`). |
| Data and API changes | - No migration.<br>- New endpoint `POST /api/ai/plan/dreams/{dreamId}/blocker-analysis?language=en\|km` returning `BlockerAnalysis { blockers[], blockedCount, waitingCount, gapCount, heldUpSteps, pattern, aiChecked, requestId }`. Each `BlockerItem` carries `itemType`, `itemId`, `code`, `title`, `kind`, `goalId`, `goalTitle`, `stepId`, `stepTitle`, `reason`, `priority`, `dueDate`, `overdue`, `daysStuck`, `timesBlocked`, `heldUpSteps`, `goalAtRisk`, `obstacleType`, `obstacleTypeGuessed`, `obstacleId`, `hasHelper`, `score`, `rootCause`, `firstMove`, `helper`.<br>- `BlockerAnalysis` also carries `candidates[]` (possibly blocked): `itemType`, `itemId`, `code`, `title`, `goalId`, `goalTitle`, `stepId`, `stepTitle`, `signal` (OVERDUE_NO_CHANGE, STALLED, SOMETHING_MISSING, KEEPS_SLIPPING, AI), `daysOverdue`, `daysSinceChange`, `daysInProgress`, `progressPercent`, `reschedules`, `resources`, `suggestedType`, `suggestedReason`, `fromAi`.<br>- New endpoint `POST /api/blocks` (Mark as blocked; no AI) with `{ itemType: TASK\|STEP, itemId, obstacleType, reason, severity }`, returning `{ itemType, itemId, obstacleId, obstacleCreated }`.<br>- New AI feature name `BLOCKER_ANALYSIS`, added to the plan features (rating, metrics, plan model choice).<br>- `PartnerRepository.existsByUser_IdAndRelatedTask_IdAndArchivedFalse`. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

5 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BA-NFR-01` | User scoping on the endpoint; another user's dream answers 404 | Non-functional requirements | Built |
| `BA-NFR-02` | The rule half answers in under 1 s on the server for a dream with 50 steps and 500 tasks (one status-history query per step) | Non-functional requirements | Built |
| `BA-NFR-03` | WCAG 2.2 AA in every interface style, mode and language; each card has an accessible name ("Blocker 1: title") | Non-functional requirements | Built |
| `BA-NFR-04` | Khmer drafts for all new text in `km-review-v28.csv`; no clipping at 360px | Non-functional requirements | Built |
| `BA-NFR-05` | Backend and frontend tests cover ranking without AI, the empty dream, the AI merge (unknown keys dropped), ownership, the card facts and links, the break-down action, marking a task and a step as blocked (with obstacle reuse and the reason rule), and the possibly-blocked signals and actions | Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

14 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BAC-01` | With AI off, Analyse blockers lists every Blocked and Waiting task and step and every gap that needs a helper in the dream, with a note that only the built-in analysis ran | Acceptance criteria | Built; UAT result not recorded |
| `BAC-02` | A Critical Blocked task that holds up two later steps is listed above a Low Waiting task in the same step | Acceptance criteria | Built; UAT result not recorded |
| `BAC-03` | Each card shows the facts in §2.2 that apply, and the "who can help" role for its missing type | Acceptance criteria | Built; UAT result not recorded |
| `BAC-04` | Record as an obstacle opens the obstacle form with the task, step and reason filled in; Find a helper opens the partner form with the goal and support type filled in; Break into smaller tasks opens the break-down dialog | Acceptance criteria | Built; UAT result not recorded |
| `BAC-05` | With AI on and consent given, each of the top blockers shows a root cause, a first move and who to ask; an AI answer for an item not in the plan is never shown | Acceptance criteria | Built; UAT result not recorded |
| `BAC-06` | A dream with nothing stuck shows the empty message | Acceptance criteria | Built; UAT result not recorded |
| `BAC-07` | Another user's dream answers 404 | Acceptance criteria | Built; UAT result not recorded |
| `BAC-08` | Nothing in the plan changes until the user saves through one of the linked pages or dialogs | Acceptance criteria | Built; UAT result not recorded |
| `BAC-09` | Frontend and backend builds and tests pass | Acceptance criteria | Built; UAT result not recorded |
| `BAC-10` | From the assistant, a user marks a task as blocked with "Missing: Money" and a reason; the task shows Blocked with that reason on the map and the Tasks board, an open Money obstacle is on the task, and the task appears in the ranked blockers | Acceptance criteria | Built; UAT result not recorded |
| `BAC-11` | Marking a step as blocked sets it to Blocked, gives it a gap kind if it had none, and records an obstacle; marking it again reuses the open obstacle | Acceptance criteria | Built; UAT result not recorded |
| `BAC-12` | Mark as blocked with no reason is refused | Acceptance criteria | Built; UAT result not recorded |
| `BAC-13` | A task 9 days overdue that has not changed for 10 days, and not marked Blocked, appears under Possibly blocked; Mark as blocked moves it to the ranked blockers; Not blocked hides it from the current view | Acceptance criteria | Built; UAT result not recorded |
| `BAC-14` | With AI on, Possibly blocked may show AI items; an AI item for a record outside the dream is never shown | Acceptance criteria | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Nov 24, 2026 |
| Document control | This is draft 28.0.1. It keeps every requirement in BRD 27.0.3 and the earlier BRDs. It adds a **blocker analysis** to the plan assistant on the Vision Map page: one action that finds everything holding a dream back, ranks it by impact, explains what each blocker holds up and what is missing, and points to the next action. With AI, it also suggests a likely root cause and a first move for each blocker.<br>The assistant can also **define** blocks inside the plan: the user can **mark a task or step as blocked** (what is missing and why) from the assistant, and the analysis lists work that is **possibly blocked** but not yet marked, so the user can confirm or dismiss it.<br>**Item:** Document · **Value:** Business Requirements Document (BRD) – Blocker analysis addendum<br>**Item:** Version · **Value:** 28.0.1 – Draft<br>**Item:** Parent documents · **Value:** CLAUDE.md core hierarchy and business rules (BR-6 blocker reason, BR-9 overdue, BR-12 soft delete, BR-13 and BR-14 user scoping), BRD 9 (AI with consent, the daily limit and the monthly cap; AI-FR-09 plan check), BRD 11 (PB-FR-34 rating, PB-NFR-03 session limit), BRD 15 (AH-FR-35 partner matches), BRD 17 (D-17-1 obstacles anchored to steps and tasks; D-17-2 blockers live on steps and tasks; BL-FR-22 gap needs a helper; BL-FR-24 to BL-FR-29 break a stuck task down), BRD 27 (D-27-7 status history and blocked time)<br>**Item:** Business owner · **Value:** To be confirmed<br>**Item:** Product owner · **Value:** To be confirmed<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 28.0.1 · **Change:** Scope added by the product owner (24 Nov 2026): the assistant must also **define** blocking, both options. Option 1, mark a task or step as blocked from the assistant (D-28-9, BA-FR-11 to BA-FR-13). Option 2, list work that is possibly blocked but not marked, from rules and AI, each with Mark as blocked or Not blocked (D-28-10, D-28-11, BA-FR-14 to BA-FR-17). D-28-5 now covers the analysis only. New open question Q-28-6 · **Author:** BA<br>**Version:** 28.0.0 · **Change:** First draft, from the product owner's request of 24 Nov 2026 ("under page vision map please help improve on plan assistant to help analysis blocking"). Written after the feature was built at the product owner's request, so it records the built behaviour; open questions Q-28-1 to Q-28-5 ask the product owner to confirm the choices made · **Author:** BA |
| Implementation phases | **Phase:** 1 · **Content:** Backend: `BlockerAnalysisService`, endpoint, response and AI draft records, feature registration; `BlockerAnalysisFlowTests` · **Status:** Built 24 Nov 2026<br>**Phase:** 2 · **Content:** Frontend: types, `analyseBlockers` API, `BlockerAnalysisResult` panel, assistant button, tasks passed from the page; Khmer drafts; tests and contract snapshot · **Status:** Built 24 Nov 2026<br>**Phase:** 2b · **Content:** Define blocking (28.0.1): `POST /api/blocks`, possibly-blocked signals and AI candidates, `MarkBlockedDialog`, the assistant's task picker and Mark as blocked, possibly-blocked cards; tests · **Status:** Built 24 Nov 2026<br>**Phase:** 3 · **Content:** `UAT_V28.md`, Khmer review of `km-review-v28.csv`, user guide section, CHANGELOG · **Status:** CHANGELOG and Khmer drafts done; UAT, review and user guide pending |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-28-1` | Days stuck is the **total** time a task has spent Blocked (or Waiting), across every time it was blocked. Should it be only the **current** stretch? · **Proposed answer:** Keep the total, and show "Blocked N times" beside it, so a task that keeps getting stuck stays near the top. Revisit after UAT | Open questions | Proposed answer; product owner to confirm |
| `Q-28-2` | Later steps held up counts only steps with a sequence number. Should undated or unnumbered steps count too? · **Proposed answer:** No: without an order the app cannot say a step waits on another. Steps added through the plan assistant are numbered; others can be numbered in the step form | Open questions | Proposed answer; product owner to confirm |
| `Q-28-3` | Are the impact score weights (§3.2) right? · **Proposed answer:** Use them for UAT; the product owner may re-weight after seeing real plans. The score is never shown, so changing it does not confuse users | Open questions | Proposed answer; product owner to confirm |
| `Q-28-4` | Send only the top 8 blockers to AI? · **Proposed answer:** Yes, to keep the request small and within the monthly cap; the rule half still lists up to 15 | Open questions | Proposed answer; product owner to confirm |
| `Q-28-5` | Should the same analysis appear on the Dashboard or Today page, or for a coach? · **Proposed answer:** Not in V28. If wanted, a later BRD can reuse the endpoint; a coach view would need the D-6 read rule | Open questions | Proposed answer; product owner to confirm |
| `Q-28-6` | Should **Not blocked** be remembered, so a dismissed item does not come back on the next run? · **Proposed answer:** Not in 28.0.1 (D-28-11): dismissals are not stored. If users find repeats annoying in UAT, store a dismissal per item for 30 days | Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
