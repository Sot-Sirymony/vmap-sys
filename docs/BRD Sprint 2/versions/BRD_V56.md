# BRD detail – V56: Build my plan, stage 1: a dream clear enough to plan (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V56 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | The first stage of Build my plan shows the dream (title, why it matters, what success looks like, target date), says which parts are missing, offers an **Edit the dream here** form, and, with AI, asks up to three questions one at a time. It is the base of the whole plan, and today it is weaker than it looks:<br>- **"Clear" means "not empty".** The stage checks only that why, success and date are filled. "Get fit" with why "yes" and success "fit" gets the green message "You are ready to plan." Nothing helps the user make a part **better**.<br>- **Two modes, and a way out.** The dream is shown read-only; editing opens a separate form; the missing-parts notice links to the dream page, which leaves the builder. Edits in the form are lost if the user presses Next before saving.<br>- **Answers do not reach the dream.** An AI question about why the dream matters is answered, but the answer goes into the draft only, unless a box "Also save this to my dream" (off by default) is ticked. The dream then still says "Why it matters: Not written yet" and the missing notice stays.<br>- **"Stop asking" says the dream is clear.** Pressing **Stop asking** shows "Your dream is clear enough to plan.", which is not what happened.<br>- **No restatement.** BRD 31 lets the Dream Coach restate a dream in one sentence from the user's own words; the builder never offers it.<br>V56 fixes these in three phases: **one clear dream card** (inline fields, clarity checks), **questions that fill the dream** (AI and non-AI), then **a clear finish** (restatement, honest end, phone, accessibility, close-out). |

## 2. Project Background

### Register of problem statements from the source BRDs

16 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Clarity check · **What happens today:** `missingDreamParts` checks only that why, success and date are present; any text passes · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-02` | **Where:** Clarity check · **What happens today:** No guidance on what makes each part good (specific what, a real reason, a measurable result, a realistic date) · **Quality hurt:** E, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-03` | **Where:** Dream view · **What happens today:** Read-only display; a separate **Edit the dream here** form switches the whole area into edit mode · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-04` | **Where:** Dream view · **What happens today:** Unsaved edits in that form are lost on Next, Back or a stage click, with no warning · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-05` | **Where:** Missing notice · **What happens today:** "Still missing: …" with **Open the dream page**, which leaves the builder · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-06` | **Where:** AI questions · **What happens today:** Answers are kept in the draft; they reach the dream only if **Also save this to my dream** (off by default) is ticked; a question without a field never reaches the dream · **Quality hurt:** E, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-07` | **Where:** AI questions · **What happens today:** Nothing starts until the user presses **Ask me questions first**; nothing says what the questions are for or that they use the AI allowance · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-08` | **Where:** AI questions · **What happens today:** **Stop asking** shows "Your dream is clear enough to plan." · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-09` | **Where:** Answers · **What happens today:** "Your answers" list cannot be edited or removed, yet it feeds every later suggestion · **Quality hurt:** P, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-10` | **Where:** Restatement · **What happens today:** No one-sentence restatement of the dream (BRD 31 offers it in the Dream Coach) · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-11` | **Where:** Context · **What happens today:** The vision area and the dream type (short-term, long-term, lifetime) are not shown or changeable here · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-12` | **Where:** Without AI · **What happens today:** "Questions to think about": four static questions at the bottom, not linked to any field · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-13` | **Where:** Date · **What happens today:** No hint when the target date is in the past or today · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-14` | **Where:** Rules · **What happens today:** The dream's R-02 checks (why, success, date, priority) appear only at Check and add · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-15` | **Where:** Messages · **What happens today:** Two success messages can show at once ("You are ready to plan." and "Your dream is clear enough to plan.") · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |
| `P-16` | **Where:** Phone · **What happens today:** Two-column date and priority; the long view, the form and the questions stack into one long scroll · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V56 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Arrive · **Current state:** Title, three fields read-only, Edit button, missing notice, optional AI button, static questions · **Future state (V56):** One **dream card**: area and type line ("Health · Long-term · High"), then five parts in the method's order: **What you want** (title), **Why it matters**, **What success looks like**, **When** (target date), **Priority**. Each part is a field that can be edited in place, with its state: **Clear**, **Could be clearer** or **Missing**<br>**Moment:** See what is unclear · **Current state:** "Still missing: Why it matters" · **Future state (V56):** A line at the top: "{n} of 4 parts clear." Each unclear part shows one short hint and an example, e.g. Success: "Say how you will know. A number or a clear test helps. *Example: run 5 km without stopping*"<br>**Moment:** Edit · **Current state:** Separate form; lost on Next · **Future state (V56):** Inline: tap a part, type, it saves when you leave the field (with "Saved" and Undo); Next with an unsaved field saves it first<br>**Moment:** Questions (AI) · **Current state:** **Ask me questions first** · **Future state (V56):** **Help me make it clearer** (one line: "Up to 3 short questions. Uses your AI allowance."). Each question names the part it is about; the answer box sits under that part; **Use as {part}** is on when the part is empty or unclear, off when it is clear. A question with no part is kept as a note for later suggestions<br>**Moment:** Questions (no AI) · **Current state:** Static list at the bottom · **Future state (V56):** Each unclear part offers **Answer a question**: one question from the method, in place, whose answer fills that part<br>**Moment:** Answers · **Current state:** Read-only list · **Future state (V56):** **Your notes for the plan** (folded): each answer with **Edit** and **Remove**; "These shape your goal suggestions."<br>**Moment:** Restatement · **Current state:** Not offered · **Future state (V56):** After the questions, or on request (AI on): "Your dream in one sentence: …" from your words only, with **Use as my dream title** and **Keep mine**<br>**Moment:** Date · **Current state:** Any date · **Future state (V56):** "That date has passed." for a past date; "In {n} months" under a set date<br>**Moment:** Stop · **Current state:** **Stop asking** → "clear enough" · **Future state (V56):** **That's enough questions** → "OK. {n} parts could still be clearer; you can plan anyway."<br>**Moment:** Finish · **Current state:** Two success messages, Go to goals · **Future state (V56):** One end line: all clear → "Your dream is clear. Next: goals." with **Next**; otherwise **Plan anyway** and **Keep improving**. Moving on is never blocked (R-02 stays Should) |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Block moving on until the dream is clear · **Why it was deleted:** The plan is the user's (BR-56-04); R-02 is Should · **Can come back if:** –<br>**Candidate:** AI scores the dream's wording · **Why it was deleted:** Costs allowance on every keystroke; rule-based hints are explainable · **Can come back if:** Rule hints miss common vague dreams (Q-56-4)<br>**Candidate:** AI writes why or success for the user · **Why it was deleted:** Breaks "only the user's words" (BRD 31) · **Can come back if:** –<br>**Candidate:** A long wizard, one screen per part · **Why it was deleted:** Five short parts fit one card; a wizard slows the already-clear user · **Can come back if:** Test users get lost on one card<br>**Candidate:** SMART letters shown on screen · **Why it was deleted:** Jargon; the hints say the same in plain words · **Can come back if:** –<br>**Candidate:** Create a new vision area here · **Why it was deleted:** The Vision Areas page does it; picking is enough · **Can come back if:** Users often need a new area mid-plan<br>Kept, but **simplified**: clarity checks are four plain rules (§8 FR-56-03), not a score. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | Users leave stage 1 with a dream that is specific, meaningful, measurable and dated · **Measured by:** Reviewer rating of test dreams (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | Users know what is still unclear and fix it without leaving the stage · **Measured by:** Test task (KPI-02) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | Stage 1 takes a few minutes, not a long form · **Measured by:** Test time (KPI-03) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | Answers given to questions are never "lost" from the dream · **Measured by:** Test question (KPI-04) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-05` | Goal suggestions improve because the dream is clearer · **Measured by:** Goals approved without edits (KPI-06) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Test dreams rated clear on all four parts by the reviewer · **Source:** Usability test · **Proposed target:** 4 of 5 (with or without AI) | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Test users who can say which part of their dream is unclear and fix it without leaving the stage · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Time on stage 1 for a vague dream · **Source:** Usability test · **Proposed target:** Under 5 minutes for 4 of 5 users | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | Test users who say their answers are in the dream · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | Dreams with all four parts clear when the plan is added · **Source:** Database counts (states only) · **Proposed target:** Double the baseline after 8 weeks | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Suggested goals approved without edits · **Source:** Database counts · **Proposed target:** 20% more than the baseline | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V56 UAT cases with a recorded result; Khmer strings and word lists reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines from the phase 1 test and from totals a developer counts on the database (no dream text, D-23-3). Targets are proposals (Q-56-7). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - Stage 1 of Build my plan (**Your dream**, BRD 53): the dream card, inline editing of the dream's fields, clarity checks and hints, AI questions and answers, the non-AI guide, the restatement, the stage's end, phone and accessibility, English and Khmer wording.<br>- A rule-based dream clarity check on the server, shared with R-02 so stage 1 and Check and add agree. |
| 4. Scope › 4.2 Out of scope | Removed under step 2 (see §7.6):<br>- Making R-02's dream checks Must (they stay Should: a user may plan a dream that is not fully clear).<br>- AI grading of the dream's wording.<br>- Choosing or creating a vision area from scratch here (picking an existing area is in scope; the Vision Areas page creates them).<br>- Writing the dream for the user (AI may restate only from the user's own words, BRD 31).<br>- The inner blockers panel (BRD 53 FR-53-07, unchanged).<br>Unchanged: dream edits save to the dream directly (DC-FR-18), as today; the AI session limit and consent; answers kept in the draft for later suggestions (PB-FR-09); D-23-3. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

6 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | Dreams arrive as described in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | Simple rules (word counts, word lists, a number or date) catch most vague parts well enough to be useful hints | 12.1 Assumptions | Assumption recorded |
| `A-03` | BRD 53 is built (stage 1 named Your dream, stage marks, safe saving) | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | BRD 53 built; BRD 31 rule service and restatement check (built) | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Khmer reviewer for word lists, thresholds, hints and examples | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Five test participants, a design reviewer and a dream reviewer, phases 1 and 3 | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

24 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-56-01` | **Dream card**: a context line (vision area · dream type · priority, each changeable from a small menu; area from the user's existing areas) and five parts in this order: What you want (title), Why it matters, What success looks like, When (target date), Priority. Each part shows its label, its value (or "Not written yet"), its state and, when not clear, one hint · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-02` | **Inline editing**: a part becomes a field on tap or Enter; it saves to the dream when focus leaves it or on Enter (single-line parts), with "Saved" and **Undo** (restores the earlier value) for 10 seconds. Next, Back, a stage click or leaving the page with a changed field saves it first; a failed save keeps the text and shows **Try again** under the part · **Serves:** F, P · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-03` | **Clarity checks** (rule-based, on the server, no AI): **What you want**: at least 3 words and not only a general word (a short list of vague words per language, e.g. "happy", "better", "success", "rich", Q-56-4) → else Could be clearer; **Why it matters**: at least 8 words → else Could be clearer; **What success looks like**: contains a number, a date, or a test word from a short list ("without", "every", "at least", "by", "pass", "finish") → else Could be clearer; **When**: a date after today → a past date or today is Could be clearer. Empty is Missing. Priority is Missing or Clear · **Serves:** U, E · **BR:** 8, 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-04` | **One check, two places**: the same server check returns the part states for stage 1 and feeds R-02 (dream parts). R-02 gains Should items DREAM_VAGUE_TITLE, DREAM_SHORT_WHY, DREAM_SUCCESS_NOT_MEASURABLE and DREAM_DATE_PASSED with the same hint texts. Their level stays Should · **Serves:** E · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-05` | **Hints and examples**: each part has one plain hint and one example, in original wording, shown under the part only when it is not clear; examples come from a short list per part and language, never from other users' data · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-06` | **Clarity line**: "{n} of 4 parts clear" (What you want, Why it matters, What success looks like, When) at the top of the card, announced when it changes; it feeds BRD 53's stage mark (Done when 4 of 4 or the user chose Plan anyway) · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-07` | **Help me make it clearer** (AI on): a button with the line "Up to 3 short questions. Uses your AI allowance." The AI asks about the most important unclear part first (the clarify request sends the part states). Each question shows **under the part it is about** with its answer box; questions without a part show under the card · **Serves:** E, F · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-08` | **Answers fill the dream**: under each answer box, **Use as {part}** is ticked by default when that part is Missing or Could be clearer, unticked when it is Clear. With it ticked, the answer replaces the part's value (with Undo) and is kept as a note; without, it is kept as a note only. A When answer uses a date picker. (PB-FR-10's tick-to-save stays, with a better default) · **Serves:** U, F · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-09` | **Your notes for the plan**: the kept answers, folded, each with **Edit** and **Remove**, under "These shape your goal suggestions." Edited or removed notes are used from the next suggestion on · **Serves:** P, U · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-10` | **Without AI** (or AI allowance used up): each unclear part offers **Answer a question**, opening one method question in place (What you want: "What exactly do you want to have, do or be?"; Why: "Why does this matter to you, and to whom?"; Success: "How will you know you have done it? What could you count or show?"; When: "By when do you want to achieve it?"). The answer fills the part (with Undo) · **Serves:** E, F · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-11` | **Restatement** (AI on): after the questions, or from **Say it in one sentence**, the AI restates the dream in one sentence from the user's title, parts and notes only (BRD 31 rule); shown with **Use as my dream title** (with Undo) and **Keep mine**. It uses the Dream Coach's instructions (`DreamCoachIntakeService`: keep the user's meaning and words; add no places, numbers or facts); nothing changes until the user chooses Use. Whether to add a server check that the sentence adds no new numbers or dates is Q-56-8 · **Serves:** U · **BR:** 11 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-56-12` | **That's enough questions**: replaces Stop asking; ends the questions and says "OK. {n} parts could still be clearer; you can plan anyway." (or "Your dream is clear." when all are) · **Serves:** E, P · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-13` | **Stage end**: one line at the end of the card. All four clear: "Your dream is clear. Next: goals." with **Next**. Otherwise: "{n} parts could be clearer." with **Keep improving** (focuses the first unclear part) and **Plan anyway** (moves to Goals and records the choice for the stage mark). Never both success messages · **Serves:** E · **BR:** 9, 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-14` | **Already clear**: when all four parts are clear on arrival, the card opens with "Your dream is clear." and **Looks good, plan it** as the main action; editing stays one tap away · **Serves:** F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-15` | **Date help**: under When, "In {n} months" (or weeks) for a future date, "That date has passed." for a past one; for a dream type Short-term with a date more than 12 months away, the hint "Short-term dreams are usually within a year. Change the type or the date?" · **Serves:** U · **BR:** 8 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-56-16` | **From the Dream Coach**: a dream saved by the Dream Coach (which starts the builder at Goals) shows its stage 1 mark from the same checks, so the user sees at a glance if anything is unclear · **Serves:** E · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-17` | **API**: `GET /api/dreams/{id}/clarity` returns the part states and hint keys; the clarify AI request accepts the part states; R-02 uses the same check (FR-56-04). No change to the dream's fields · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-18` | **Phone (below 600 px)**: one column; the context line wraps into chips; each part full width; the question and its answer box under the part; Next and Plan anyway stay visible at the bottom (BRD 53 FR-53-21) · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-19` | **Usability test**: `docs/UX_TEST_PLAN_STAGE1.md`, five tasks (make "Get fit" clear enough to plan, with AI; the same without AI; fix a past date; correct an answer you gave; confirm an already clear dream), five users before (phase 1) and after (phase 3); a reviewer rates each resulting dream on the four parts · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-56-20` | Docs: `UAT_V56.md`, user guide (Build my plan, Your dream), API (clarity), CHANGELOG, `km-review-v56.csv` (hints, examples, vague-word list) · **Priority:** Must | 8. Functional requirements | Built |
| `US-56-01` | See what is unclear (Vague dreamer) | 10. User stories and acceptance criteria | Built |
| `US-56-02` | Questions that fill the dream (AI-assisted) | US-56-01 – See what is unclear | Built |
| `US-56-03` | Without AI (No AI) | US-56-02 – Questions that fill the dream | Built |
| `US-56-04` | Move on with confidence (All) | US-56-03 – Without AI | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

13 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-56-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about the user | 7.1 Step 1 – Question every requirement | Built |
| `BR-56-02` | No change alters R-02's levels, the AI rules (restate only from the user's words, consent, allowance) or D-23-3 · **Requested by:** Product owner · **Why:** Trust | 7.1 Step 1 – Question every requirement | Built |
| `BR-56-03` | Stage 1 is tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-56-04` | A clarity check is a hint, never a gate: the user may always move on · **Requested by:** Product owner · **Why:** The plan is the user's | 7.1 Step 1 – Question every requirement | Built |
| `BR-56-05` | Remove the separate edit mode and the link to the dream page from the stage · **Requested by:** Design reviewer · **Why:** P-03, P-05 | 7.2 Step 2 – Delete | Built |
| `BR-56-06` | Remove the static "Questions to think about" list; its questions move to their parts · **Requested by:** Design reviewer · **Why:** P-12 | 7.2 Step 2 – Delete | Built |
| `BR-56-07` | Remove the "clear enough" message after Stop asking · **Requested by:** Planner · **Why:** P-08 | 7.2 Step 2 – Delete | Built |
| `BR-56-08` | One dream card with five parts, each with one state and one hint · **Requested by:** Planner · **Why:** P-01, P-02 | 7.3 Step 3 – Simplify | Built |
| `BR-56-09` | One end line for the stage · **Requested by:** Design reviewer · **Why:** P-15 | 7.3 Step 3 – Simplify | Built |
| `BR-56-10` | An answer goes into the part it is about, in one tap · **Requested by:** Planner · **Why:** P-06 | 7.4 Step 4 – Accelerate | Built |
| `BR-56-11` | A clear dream is confirmed in one tap · **Requested by:** Planner · **Why:** Already-clear persona | 7.4 Step 4 – Accelerate | Built |
| `BR-56-12` | Clarity states are computed by one server check, also used by R-02, so stage 1 and Check and add never disagree · **Requested by:** Product owner · **Why:** P-14 | 7.5 Step 5 – Automate | Built |
| `R-02` | Rules pass a vague part (e.g. a number with no meaning) · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Hints, not grades; AI questions remain for depth ‖ dream items stay Should; moving on is never blocked (BR-56-04). | 12.2 Constraints | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the stage 1 UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-56-01` | **Area:** Performance · **Requirement:** The clarity check answers in under 150 ms and runs after each saved part; the stage is usable before AI answers | 9. Non-functional requirements | Built |
| `NFR-56-02` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Part states are text, not colour alone; each hint is linked to its field (`aria-describedby`); "Saved", Undo and the clarity line are announced; questions move focus to their answer box | 9. Non-functional requirements | Built |
| `NFR-56-03` | **Area:** Language · **Requirement:** Clarity rules work in Khmer: word counts use Khmer word segmentation or, where unavailable, a character threshold agreed with the Khmer reviewer (Q-56-5); vague-word and test-word lists exist in both languages | 9. Non-functional requirements | Built |
| `NFR-56-04` | **Area:** Privacy · **Requirement:** Clarity checks run on the server without AI; AI is used only when the user asks, with consent and allowance as today; examples never come from other users; admins never see plan data (D-23-3) | 9. Non-functional requirements | Built |
| `NFR-56-05` | **Area:** Security · **Requirement:** The clarity endpoint is user-scoped (404 otherwise) and in the access sweep | 9. Non-functional requirements | Built |
| `NFR-56-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

16 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-56-01` | **Given:** Dream "Get fit", why "yes", success empty, no date · **When:** I open stage 1 · **Then:** "0 of 4 parts clear"; What you want and Why Could be clearer, Success and When Missing, each with a hint and example | US-56-01 – See what is unclear | Built; UAT result not recorded |
| `AC-56-02` | **Given:** That dream · **When:** I go straight to Check and add · **Then:** R-02 shows the same four items as Should, with the same hints | US-56-01 – See what is unclear | Built; UAT result not recorded |
| `AC-56-03` | **Given:** Success "Run 5 km without stopping" · **When:** I leave the field · **Then:** It saves with Undo; Success becomes Clear; the line says one more part clear | US-56-01 – See what is unclear | Built; UAT result not recorded |
| `AC-56-04` | **Given:** AI on, Why unclear · **When:** I choose Help me make it clearer · **Then:** The first question shows under Why it matters, with Use as Why it matters ticked | US-56-02 – Questions that fill the dream | Built; UAT result not recorded |
| `AC-56-05` | **Given:** I answer and submit · **Then:** Why it matters holds my answer (Undo offered); it is also in Your notes for the plan | US-56-02 – Questions that fill the dream | Built; UAT result not recorded |
| `AC-56-06` | **Given:** A note · **When:** I edit it in Your notes · **Then:** The next goal suggestion uses the edited note | US-56-02 – Questions that fill the dream | Built; UAT result not recorded |
| `AC-56-07` | **Given:** Two questions answered · **When:** I choose That's enough questions · **Then:** "OK. 1 part could still be clearer; you can plan anyway." No "clear enough" message | US-56-02 – Questions that fill the dream | Built; UAT result not recorded |
| `AC-56-08` | **Given:** Questions done · **When:** I choose Say it in one sentence · **Then:** The sentence is shown; my title changes only when I choose Use as my dream title, with Undo | US-56-02 – Questions that fill the dream | Built; UAT result not recorded |
| `AC-56-09` | **Given:** AI off, Success missing · **When:** I choose Answer a question on Success · **Then:** The method question shows in place; my answer fills Success | US-56-03 – Without AI | Built; UAT result not recorded |
| `AC-56-10` | **Given:** AI allowance used up · **When:** I open stage 1 · **Then:** The same non-AI questions are offered; a line says AI questions are used up for this draft | US-56-03 – Without AI | Built; UAT result not recorded |
| `AC-56-11` | **Given:** All four parts clear on arrival · **When:** I open stage 1 · **Then:** "Your dream is clear." with Looks good, plan it | US-56-04 – Move on with confidence | Built; UAT result not recorded |
| `AC-56-12` | **Given:** Two parts unclear · **When:** I choose Plan anyway · **Then:** Goals opens; stage 1's mark is Done (planned anyway); R-02 still lists the two Should items | US-56-04 – Move on with confidence | Built; UAT result not recorded |
| `AC-56-13` | **Given:** Target date last month · **When:** I look at When · **Then:** "That date has passed." and Could be clearer | US-56-04 – Move on with confidence | Built; UAT result not recorded |
| `AC-56-14` | **Given:** I type in Why and press Next · **Then:** The text is saved before Goals opens | US-56-04 – Move on with confidence | Built; UAT result not recorded |
| `AC-56-15` | **Given:** Khmer is the language · **When:** I open stage 1 · **Then:** Labels, hints, examples and states are in Khmer; the checks work on Khmer text | US-56-04 – Move on with confidence | Built; UAT result not recorded |
| `AC-56-16` | **Given:** A 360 px screen · **When:** I edit parts and answer a question · **Then:** One column; no sideways scroll; Next stays visible | US-56-04 – Move on with confidence | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 13, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – **Build my plan, first stage (clarity)** user experience<br>**Item:** Version · **Value:** 56.0.0 – Draft<br>**Item:** Date · **Value:** 13 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-56-1)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 56.0.0 · **Change:** First draft. BRD 53 set the shape of the whole builder. V56 looks closely at its **first stage**, where a dream becomes clear enough to plan: what "clear" means, how the user sees and improves each part of the dream, how AI questions and answers flow into the dream, what happens without AI, and how the stage ends. Everything later in the plan (goals, steps, dates) is built on this stage. It changes no plan rule (R-02 stays a Should for the dream), no AI rule and no privacy rule · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has in the first stage of Build my plan: how easy it is to say clearly what they want, how efficient and pleasant that feels, and whether they leave with a dream that the next stages can really plan from. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Does the user know what a clear dream needs, and what is still unclear in theirs? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How quickly can they fix each part, with or without AI, without leaving the stage? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does it feel like a kind coach, not an exam; is nothing typed ever lost? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Is the dream, when they move on, specific, meaningful, measurable and dated? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data exists. This BRD rests on:<br>- **A heuristic review as built** (13 Dec 2026): `ClarifyStage.tsx`, `missingDreamParts` in `draftModel.ts`, the clarify answer shape (`ClarifyDraft`: done, question, field) in `AiDrafts.java`, and the dream checks of R-02 in `PlanRuleService.java` (DREAM_NO_WHY, DREAM_NO_SUCCESS, DREAM_NO_DATE, DREAM_NO_PRIORITY, all Should). Each problem in §3.1 points at what the stage does today.<br>- **BRD 53 is assumed built first** (stage name **Your dream**, inner blockers as a panel at its end, Things to fix, safe saving). V56 does not repeat it.<br>- **The method** (CLAUDE.md, "When the user enters a dream"): what exactly, why it matters, what success looks like, target date, which area. V56 uses these five, in original wording.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-56-7).<br>Assumption A-01: most users arrive with a dream that has a title and some of why, success and date, often short or vague ("Get fit", "yes", "be happy"). About half use AI. |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Usability test on today's stage 1 (FR-56-19); dream card, inline editing, clarity checks, one check for R-02, hints, clarity line (FR-56-01 to 06); clarity endpoint (FR-56-17) · **Why this order:** Baseline, then show what is unclear<br>**Phase:** 2 · **Content:** Help me make it clearer, answers fill the dream, notes, without AI, That's enough questions (FR-56-07 to 10, 12) · **Why this order:** Questions that fill the dream<br>**Phase:** 3 · **Content:** Restatement, stage end, already clear, date help, from the Dream Coach (FR-56-11, 13 to 16); phone (FR-56-18); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-56-19, 20) · **Why this order:** A clear finish, then measure and release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

4 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Rules mark a good part as "could be clearer" (false alarms) · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** Hint wording is gentle; never blocks; word lists reviewed after the phase 1 test | 12.4 Risks | Risk recorded in V56 |
| `R-03` | Answers overwrite a part the user liked · **Likelihood:** Low · **Impact:** Medium · **Mitigation:** Use as is off for clear parts; Undo on every fill | 12.4 Risks | Risk recorded in V56 |
| `R-04` | Khmer word counting is unreliable · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** Character threshold fallback (NFR-56-03, Q-56-5) | 12.4 Risks | Risk recorded in V56 |
| `R-05` | More R-02 Should items feel like nagging at Check and add · **Likelihood:** Low · **Impact:** Low · **Mitigation:** Same items the user already saw in stage 1, accepted once with Plan anyway | 12.4 Risks | Risk recorded in V56 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - AI restates only from the user's words; never writes why or success for them.<br>- No book text in the interface; hints and examples are original. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope and the clarity checks · **Named person:** To be named (Q-56-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording, examples and hints · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Vague dreamer** ("Get fit") · **Goal:** Turn a feeling into something plannable · **What V56 gives them:** Per-part hints with examples; questions that fill the dream<br>**Persona:** **Already clear** · **Goal:** Confirm and move on fast · **What V56 gives them:** All four parts "Clear" at a glance; **Looks good, plan it**<br>**Persona:** **AI-assisted** · **Goal:** Let questions do the work, keep their own words · **What V56 gives them:** Answers land in the right field; a restatement to use or ignore<br>**Persona:** **No AI** · **Goal:** Get the same help without AI · **What V56 gives them:** A guided question per part, with an example, in place<br>**Persona:** **Coach** · **Goal:** Unchanged · **What V56 gives them:** Sees only what participants share (D-6) |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

8 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-56-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-56-2` | Should Plan anyway count as Done for the stage mark (BRD 53 FR-53-02)? · **Proposed answer:** Yes, labelled "Done (planned anyway)" | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-56-3` | Should the answer box default (Use as {part}) be on for empty and unclear parts? · **Proposed answer:** Yes | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-56-4` | Which vague words and test words go in the lists, in English and Khmer? · **Proposed answer:** Start with about 20 each; review after phase 1 | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-56-5` | How are words counted in Khmer? · **Proposed answer:** Segmentation where available, else a character threshold set by the Khmer reviewer | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-56-6` | Should the new R-02 items also show on the Plan checklist's Dream statement row (BRD 54)? · **Proposed answer:** Yes, as the row's detail, from the same check | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-56-7` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-56-8` | Should the server reject a restatement that contains a number or date not in the user's words? · **Proposed answer:** Yes, a simple check; the Dream Coach relies on instructions only today | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
