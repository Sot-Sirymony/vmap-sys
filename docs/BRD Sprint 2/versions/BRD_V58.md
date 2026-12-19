# BRD detail – V58: Build my plan, step 3: goals that add up to the dream (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V58 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | Step 3 lists the dream's goals: those already in the plan (titles only, grey), and new ones as cards with title, success criteria, target date and priority. With AI, **Suggest goals** and **Suggest a stretch goal** add suggestions, which the user can lock, swap (**Another option**), refine as a set (Fewer, More, Smaller, Bolder, Earlier, Later), arrange, remove, and must approve. The engine is capable. Using it is harder than it needs to be:<br>- **The dream is out of sight.** Goals are chosen without the dream's success line or date on screen, so users cannot check that a goal serves the dream or fits its date.<br>- **The AI's reasons are thrown away.** Each suggestion comes with "why this goal serves the dream" and a short description; the step shows neither (`reason` is not kept in the draft; `description` is kept but not shown).<br>- **"Stretch" is invisible.** A stretch goal is stored as such but looks like any other goal, and nothing explains what **Suggest a stretch goal** will do.<br>- **Measures of done are a blank box.** "Success criteria" is required, but any text passes; there is no example and no hint until a vague measure causes trouble later.<br>- **Dates conflict silently.** A goal dated after the dream is a Must fix (R-04), shown only at Dates or Check and add.<br>- **"Which must come first?" cannot be answered.** The prompt asks for order, and the draft can be rearranged, but goals have no order field, so the order is lost when the plan is added.<br>- **No check that the goals add up.** Nothing asks whether, with every goal done, the dream would be done.<br>- **Small rough edges**: removing a goal removes its new steps too, with no warning and no undo; the lock icon's meaning is hidden in its label; the refine bar's six chips do not say what they change; existing goals show titles only; the five-goal guidance appears only at Check and add; a 30-second spinner with no sense of progress.<br>V58 fixes these in three phases: **goals in view of the dream** (dream strip, good measures, dates that fit, goal count), **suggestions you understand** (why, stretch, clear refine and keep, skeletons), then **goals that add up** (order, coverage check, safe remove, existing goals, phone, close-out). |

## 2. Project Background

### Register of problem statements from the source BRDs

16 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Context · **What happens today:** The dream's success line and target date are not on the step · **Quality hurt:** E, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-02` | **Where:** Suggestions · **What happens today:** `reason` from the AI is dropped (`goalFromSuggestion` does not keep it); `description` is kept but not shown · **Quality hurt:** E, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-03` | **Where:** Suggestions · **What happens today:** A stretch goal (`moonshot`) looks like any other; **Suggest a stretch goal** is not explained · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-04` | **Where:** Measure · **What happens today:** "Success criteria" label, helper "How you'll know this goal is done."; any text passes R-02; no example, no hint · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-05` | **Where:** Date · **What happens today:** No hint of the dream's date; a goal after the dream is found only at Dates or Check and add (R-04 Must) · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-06` | **Where:** Count · **What happens today:** Five or fewer new goals is advised (R-02 Should) only at Check and add · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-07` | **Where:** Order · **What happens today:** Prompt "Which must come first?"; arrange menu moves goals in the draft; `Goal` has no sequence field, so order is not saved · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-08` | **Where:** Coverage · **What happens today:** Nothing checks that the goals together would make the dream true · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-09` | **Where:** Remove · **What happens today:** The bin removes the goal and its new steps and tasks at once; no confirm, no undo · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-10` | **Where:** Lock · **What happens today:** A lock icon with "Keep {title} when refining" as its label only; its effect is unclear · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-11` | **Where:** Refine · **What happens today:** Six chips (Fewer, More, Smaller, Bolder, Earlier, Later), a note and Refine; nothing says which goals change or how · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-12` | **Where:** Existing · **What happens today:** Goals already in the plan show title only; no measure, date or step count · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-13` | **Where:** Loading · **What happens today:** Spinner and "This can take up to 30 seconds."; the page jumps when goals arrive · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-14` | **Where:** Without AI · **What happens today:** Three static prompts at the top; **Add a goal** gives an empty card · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-15` | **Where:** Rating · **What happens today:** A suggestion rating line under every request, between the question and the buttons · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |
| `P-16` | **Where:** Phone · **What happens today:** Two-column date and priority; long cards; refine chips wrap · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V58 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Arrive · **Current state:** Three prompts, then cards · **Future state (V58):** A **dream strip** at the top (sticky on scroll): dream title, "Done when: {success}", "By {date}". Then "{n} goals · 2 to 5 usually work best"<br>**Moment:** A goal card · **Current state:** Goal, Success criteria, Target date, Priority · **Future state (V58):** Numbered card (1, 2, 3…). Fields: **Goal** (a result, not an activity), **How you'll know it's done**, **By when**, Priority. Hints show under a field only when needed<br>**Moment:** Measure · **Current state:** Any text · **Future state (V58):** Same clarity rule as BRD 56 (a number, a date or a test word); "Could be clearer" with the hint "Add a number or a clear test. *Example: 3 clients signed*"<br>**Moment:** Date · **Current state:** Any date · **Future state (V58):** "By {dream date} at the latest" under the field; a later date shows at once "This is after your dream's date." with **Use {dream date}** and **Move the dream** (BRD 31 DC-FR-42)<br>**Moment:** Suggestion · **Current state:** Title and fields only · **Future state (V58):** Adds a **Why this goal** line (the AI's reason, read-only) and the description under the title; a **Stretch** chip with "A bolder goal that would make the dream bigger"<br>**Moment:** Suggest buttons · **Current state:** Suggest goals / Suggest a stretch goal · **Future state (V58):** **Suggest goals** (main) and **Suggest a stretch goal** with one line each saying what they add; skeleton cards while waiting; "Usually under 30 seconds"<br>**Moment:** Keep and swap · **Current state:** Lock icon; Another option · **Future state (V58):** **Keep** as a labelled toggle ("Kept: refining won't change this"); **Another option** unchanged<br>**Moment:** Refine · **Current state:** Six chips, note, Refine · **Future state (V58):** **Change suggestions** menu: Fewer goals, More goals, Smaller goals, Bolder goals, Sooner dates, Later dates, each with one line; "Changes {n} suggestions you have not edited or kept"; optional note<br>**Moment:** Order · **Current state:** Arrange menu; not saved · **Future state (V58):** Numbered cards with **Move up / Move down**; the order is saved with the plan and used on the vision map and Plan checklist<br>**Moment:** Coverage · **Current state:** Nothing · **Future state (V58):** Under the goals: "If all {n} goals are done, will this be true: '{success}'?" **Yes** / **Not yet**. Not yet: "What is still missing?" (a note kept for suggestions) with **Add a goal** and, with AI, **Suggest a goal for this**<br>**Moment:** Remove · **Current state:** Bin, instant · **Future state (V58):** Bin → "Removed {goal}{and its {n} new steps}. **Undo**" (10 seconds)<br>**Moment:** Existing · **Current state:** Grey titles · **Future state (V58):** Folded "Already in your plan ({n})" (BRD 53) now shows each goal's measure, date and step count, with **Add steps** (opens Steps on that goal)<br>**Moment:** Without AI · **Current state:** Prompts and an empty card · **Future state (V58):** **Add a goal** opens a card with the three method questions as field hints and a pattern: "{result} by {date}"; an example per language<br>**Moment:** Rating · **Current state:** Always shown · **Future state (V58):** Shown once after the user approves or edits suggestions from a request, folded to "Rate these suggestions" |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** AI judges coverage · **Why it was deleted:** Costs allowance; the user's own Yes / Not yet is the honest check · **Can come back if:** Users often answer Yes wrongly (Q-58-5)<br>**Candidate:** Goal dependencies · **Why it was deleted:** Steps already wait for steps; goal order is enough · **Can come back if:** Users ask for it<br>**Candidate:** Weighting goals (percent of the dream) · **Why it was deleted:** Progress is the average of goals (CLAUDE.md rule 10); weights change the formula · **Can come back if:** –<br>**Candidate:** Edit existing goals here · **Why it was deleted:** Existing items are shown, never changed, in the builder (PB rule) · **Can come back if:** –<br>**Candidate:** A goal template library · **Why it was deleted:** Examples per field cover the need · **Can come back if:** Many users write the same goals<br>**Candidate:** Make the coverage check required · **Why it was deleted:** The user decides; a hint, not a gate · **Can come back if:** –<br>Kept, but **simplified**: six refine choices remain, renamed and explained. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | Goals are measurable and fit the dream's date · **Measured by:** Reviewer rating (KPI-01); Must fixes at Check and add (KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | Users understand and trust suggestions · **Measured by:** Test question (KPI-02) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | The goals together cover the dream · **Measured by:** Test question and coverage check use (KPI-03) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | Getting to approved goals is quick · **Measured by:** Test time (KPI-04) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-05` | Goal order chosen here is kept in the plan · **Measured by:** Database check (FR-58-11) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Test goals whose measure a reviewer rates checkable · **Source:** Usability test · **Proposed target:** 80% of goals | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Test users who can say why a suggested goal was suggested · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Test users who check coverage and act on a gap · **Source:** Usability test · **Proposed target:** 4 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | Time to three approved goals with suggestions · **Source:** Usability test · **Proposed target:** Under 4 minutes for 4 of 5 users | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | GOAL_AFTER_DREAM and GOAL_NO_MEASURE items at Check and add per plan · **Source:** Database counts (rule runs) · **Proposed target:** 50% fewer than the baseline | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | System Usability Scale (SUS) for step 3 · **Source:** Usability test · **Proposed target:** 80 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V58 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are proposals (Q-58-7). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - Step 3 of Build my plan (**Goals**): dream strip, goal cards (title, measure of done, date, priority), hints and checks, AI suggestions (why, description, stretch), refine and keep, another option, loading, the AI question, the goal count, goal order, the coverage check, remove with undo, existing goals, without AI, phone and accessibility, English and Khmer wording.<br>- Keeping `reason` in the draft; a goal order saved with the plan (FR-58-11). |
| 4. Scope › 4.2 Out of scope | Removed under step 2 of the method (see §7.6):<br>- Changing R-02, R-04 levels or MAX_NEW_GOALS.<br>- AI judging whether the goals cover the dream.<br>- Goal dependencies ("goal B waits for goal A").<br>- Editing goals already in the plan from this step (the vision map and record drawer do this).<br>- Approve / Edit / Remove buttons and Approve all (BRD 53 FR-53-08, unchanged).<br>Unchanged: suggestions are never saved without approval (R-07, AI-FR-04); add all or nothing with undo; AI session limit; D-23-3. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

6 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | Users build goals as described in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | The BRD 56 measure rule works for goal measures as for the dream's success line | 12.1 Assumptions | Assumption recorded |
| `A-03` | Adding a nullable `sequence_number` to goals does not affect progress or any rule | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | BRD 53 (approve, fold, Things to fix), BRD 56 (clarity rule), BRD 57 (step numbering) built | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Product owner decision on goal order (Q-58-3) before phase 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Five test participants, a design reviewer and a goal reviewer, phases 1 and 3; Khmer reviewer | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

25 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-58-01` | **Dream strip**: at the top of step 3, sticky while scrolling the step: dream title, "Done when: {success definition}" (or "No success line yet · Add it" linking to step 1), "By {target date}" (or "No date yet"). Collapses to one line on a phone · **Serves:** E, U · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-02` | **Goal count**: "{n} goals · 2 to 5 usually work best" above the cards; above five new goals: "More than five can spread you thin. Merge or remove some?" (R-02 TOO_MANY_GOALS text, Should, unchanged) · **Serves:** E · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-03` | **Field names and hints**: Goal (hint "A result, not an activity. *Example: Land my first two paying clients*"), **How you'll know it's done** (renamed from Success criteria; hint "A number, a date or a test someone could check"), **By when**, Priority. Hints show when the field is empty or unclear, and on focus · **Serves:** E · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-04` | **Measure check**: the BRD 56 clarity rule for measures (a number, a date, or a test word) runs on each goal's measure; unclear shows "Could be clearer" with the hint and an example. It is a hint only; R-02 still checks presence (Must) as today · **Serves:** U · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-05` | **Date fit**: "By {dream date} at the latest" under By when; a date after the dream's shows at once "This is after your dream's date." with **Use {dream date}** and **Move the dream to {date}** (DC-FR-42, unchanged). This is the R-04 Must item shown early on its own step (allowed by BRD 53 FR-53-06, since the user is on the step) · **Serves:** E, F · **BR:** 10, 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-06` | **Why this goal**: suggested goals keep the AI's `reason` in the draft (new optional field on `DraftGoal`) and show it under the title as "Why this goal: {reason}", read-only; the `description` shows under it, editable under **More** · **Serves:** E, U · **BR:** 13 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-07` | **Stretch goals**: a goal with `moonshot` shows a **Stretch** chip; **Suggest a stretch goal** has the line "A bolder goal that would make the dream bigger. Keep it only if it excites you." · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-08` | **Keep**: the lock becomes a labelled toggle **Keep** / **Kept** with "Refining won't change this goal." when on; edited goals show "Edited: refining won't change this" (as today, now said) · **Serves:** E · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-09` | **Change suggestions**: a menu replaces the chip bar, with six choices and one line each (Fewer goals: "Combine into fewer, bigger goals"; More goals: "Break into more, smaller goals"; Smaller goals: "Easier to reach"; Bolder goals: "More ambitious"; Sooner dates; Later dates), a heading "Changes {n} suggestions you have not edited or kept" and an optional note. Disabled with the reason when none can change · **Serves:** E · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-10` | **Waiting for suggestions**: skeleton goal cards where suggestions will appear, "Usually under 30 seconds", and **Cancel** (ends the wait; a late answer is ignored and not charged twice). Cards appear without moving the user's focus · **Serves:** P · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-11` | **Goal order**: cards are numbered; Move up / Move down (existing arrange actions) set the order. A new nullable `sequence_number` on goals (migration) is filled when the plan is added, after existing goals; the vision map tree and Plan checklist list goals by it, then by creation (Q-58-3) · **Serves:** U · **BR:** 14 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-58-12` | **Coverage check**: below the goals (when there is at least one goal and the dream has a success line): "If all {n} goals are done, will this be true: '{success}'?" **Yes** / **Not yet**. Not yet asks "What is still missing?" (optional note, kept as a clarification for suggestions) and offers **Add a goal** and, with AI, **Suggest a goal for this** (sends the note). The answer is kept in the draft; it never blocks · **Serves:** U · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-13` | **Remove with undo**: removing a new goal shows "Removed '{goal}'" plus "and its {n} new steps" when it has any, with **Undo** for 10 seconds that restores the goal, its steps and tasks and its place · **Serves:** P · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-14` | **Existing goals**: in BRD 53's folded "Already in your plan ({n})", each goal shows its measure, date, status and "{n} steps", with **Add steps** (opens Steps on that goal, BRD 53 FR-53-10) · **Serves:** E, F · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-15` | **Without AI**: **Add a goal** opens a card with focus on Goal and the hints of FR-58-03; the AI question area, refine and stretch are hidden; one line says "AI suggestions are off. Write your goals with the hints." · **Serves:** E · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-16` | **Rating**: the suggestion rating shows once per request, folded as "Rate these suggestions", after the user approves, edits or removes one of that request's goals · **Serves:** E · **BR:** 6 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-58-17` | **AI question**: the clarifying question (PB-FR-08) shows above the goal cards with **Answer and suggest** and **Suggest anyway** (unchanged), and names its effect: "Your answer is kept for later suggestions." · **Serves:** E · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-18` | **API**: `reason` added to the stored draft goal (JSON content, no migration); `sequence_number` on goals (migration, nullable) written by add-plan in draft order; tree and checklist reads order by it. No change to suggestion, rule-check or undo contracts · **BR:** 13, 14 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-19` | **Phone (below 600 px)**: dream strip as one line that expands; one column per card; Change suggestions as a bottom sheet; Move up / down in the card menu; sticky Next (BRD 53) · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-20` | **Usability test**: `docs/UX_TEST_PLAN_STEP3.md`, five tasks (write two goals for a given dream without AI; get suggestions and say why one was suggested; make the suggestions smaller and keep one; fix a goal dated after the dream; check the goals cover the dream and add what is missing), five users before (phase 1) and after (phase 3); a reviewer rates each goal's measure · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-58-21` | Docs: `UAT_V58.md`, user guide (Build my plan, Goals), API (draft goal reason, goal sequence), CHANGELOG, `km-review-v58.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-58-01` | Goals in view of the dream (Writes own goals) | 10. User stories and acceptance criteria | Built |
| `US-58-02` | Suggestions I understand (Uses suggestions) | US-58-01 – Goals in view of the dream | Built |
| `US-58-03` | Goals that add up (Checker) | US-58-02 – Suggestions I understand | Built |
| `US-58-04` | Adding to a plan (Adding to a plan) | US-58-03 – Goals that add up | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

14 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-58-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about the user | 7.1 Step 1 – Question every requirement | Built |
| `BR-58-02` | No change alters R-02, R-04, R-07 levels, MAX_NEW_GOALS, AI rules or D-23-3 · **Requested by:** Product owner · **Why:** Trust | 7.1 Step 1 – Question every requirement | Built |
| `BR-58-03` | Step 3 is tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-58-04` | Every prompt on the step can be answered on the step (order, coverage) · **Requested by:** Planner · **Why:** P-07, P-08 | 7.1 Step 1 – Question every requirement | Built |
| `BR-58-05` | Remove the static prompts at the top; they become field hints · **Requested by:** Design reviewer · **Why:** P-14 | 7.2 Step 2 – Delete | Built |
| `BR-58-06` | Remove the always-visible rating line · **Requested by:** Design reviewer · **Why:** P-15 | 7.2 Step 2 – Delete | Built |
| `BR-58-07` | Remove the unlabelled lock icon · **Requested by:** Design reviewer · **Why:** P-10 | 7.2 Step 2 – Delete | Built |
| `BR-58-08` | The dream stays in view while choosing goals · **Requested by:** Planner · **Why:** P-01 | 7.3 Step 3 – Simplify | Built |
| `BR-58-09` | Refine choices say what they do and to which goals · **Requested by:** Planner · **Why:** P-11 | 7.3 Step 3 – Simplify | Built |
| `BR-58-10` | Problems with a goal's date or measure show on the goal, on this step · **Requested by:** Planner · **Why:** P-04, P-05 | 7.3 Step 3 – Simplify | Built |
| `BR-58-11` | A date after the dream is fixed in one tap · **Requested by:** Planner · **Why:** P-05 | 7.4 Step 4 – Accelerate | Built |
| `BR-58-12` | Existing goals lead straight to adding steps · **Requested by:** Planner · **Why:** P-12 | 7.4 Step 4 – Accelerate | Built |
| `BR-58-13` | The AI's reason is kept and shown with no extra request · **Requested by:** Planner · **Why:** P-02 | 7.5 Step 5 – Automate | Built |
| `BR-58-14` | Goal order is saved with the plan · **Requested by:** Planner · **Why:** P-07 | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the step 3 UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-58-01` | **Area:** Performance · **Requirement:** Step 3 with 10 existing and 8 new goals opens in under 500 ms; hints and date checks update in under 100 ms after typing stops | 9. Non-functional requirements | Built |
| `NFR-58-02` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Hints linked with `aria-describedby`; Keep is a toggle button with `aria-pressed`; new suggestions and Undo are announced without moving focus; skeletons are hidden from screen readers with a "Loading suggestions" status | 9. Non-functional requirements | Built |
| `NFR-58-03` | **Area:** Trust · **Requirement:** Rule levels unchanged; the server's rule check stays the gate at Check and add | 9. Non-functional requirements | Built |
| `NFR-58-04` | **Area:** Privacy · **Requirement:** The coverage note is sent to AI only with a suggestion request the user starts, under existing consent; admins never see plan data (D-23-3) | 9. Non-functional requirements | Built |
| `NFR-58-05` | **Area:** Compatibility · **Requirement:** Drafts without `reason` open as today; goals without `sequence_number` sort by creation | 9. Non-functional requirements | Built |
| `NFR-58-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

14 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-58-01` | **Given:** Dream with success "Run a 10 km race" by 1 Jun 2027 · **When:** I open step 3 · **Then:** The dream strip shows the title, "Done when: Run a 10 km race" and "By 1 Jun 2027"; it stays visible as I scroll | US-58-01 – Goals in view of the dream | Built; UAT result not recorded |
| `AC-58-02` | **Given:** A goal with measure "be fitter" · **When:** I leave the field · **Then:** "Could be clearer" with the hint and an example | US-58-01 – Goals in view of the dream | Built; UAT result not recorded |
| `AC-58-03` | **Given:** A goal dated 1 Sep 2027 · **When:** I leave the date · **Then:** "This is after your dream's date." with Use 1 Jun 2027 and Move the dream; Use sets the date | US-58-01 – Goals in view of the dream | Built; UAT result not recorded |
| `AC-58-04` | **Given:** Six new goals · **When:** I look above the cards · **Then:** "6 goals" and the more-than-five line | US-58-01 – Goals in view of the dream | Built; UAT result not recorded |
| `AC-58-05` | **Given:** I choose Suggest goals · **When:** While waiting · **Then:** Skeleton cards, "Usually under 30 seconds", Cancel | US-58-02 – Suggestions I understand | Built; UAT result not recorded |
| `AC-58-06` | **Given:** Suggestions arrive · **When:** I read one · **Then:** "Why this goal: …" under its title; its description under More | US-58-02 – Suggestions I understand | Built; UAT result not recorded |
| `AC-58-07` | **Given:** A stretch suggestion · **When:** I read it · **Then:** A Stretch chip; the Suggest a stretch goal button explained what it adds | US-58-02 – Suggestions I understand | Built; UAT result not recorded |
| `AC-58-08` | **Given:** Four suggestions, one Kept, one edited · **When:** I open Change suggestions → Smaller goals · **Then:** "Changes 2 suggestions you have not edited or kept"; only those two change | US-58-02 – Suggestions I understand | Built; UAT result not recorded |
| `AC-58-09` | **Given:** Three goals · **When:** I answer Not yet and write "nothing about training plan" · **Then:** Add a goal and Suggest a goal for this are offered; the note is kept | US-58-03 – Goals that add up | Built; UAT result not recorded |
| `AC-58-10` | **Given:** I move goal 3 to first and add the plan · **When:** I open the vision map · **Then:** Goals show in my order | US-58-03 – Goals that add up | Built; UAT result not recorded |
| `AC-58-11` | **Given:** A new goal with 4 new steps · **When:** I remove it · **Then:** "Removed '…' and its 4 new steps. Undo"; Undo restores all, in place | US-58-03 – Goals that add up | Built; UAT result not recorded |
| `AC-58-12` | **Given:** Two goals already in the plan · **When:** I open Already in your plan · **Then:** Each shows measure, date, status, step count and Add steps | US-58-04 – Adding to a plan | Built; UAT result not recorded |
| `AC-58-13` | **Given:** AI off · **When:** I choose Add a goal · **Then:** A card with focus on Goal and its hints; no refine or stretch | US-58-04 – Adding to a plan | Built; UAT result not recorded |
| `AC-58-14` | **Given:** A 360 px screen · **When:** I use step 3 · **Then:** One column; dream strip one line; no sideways scroll | US-58-04 – Adding to a plan | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 13, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – **Build my plan, step 3 (Goals)** user experience<br>**Item:** Version · **Value:** 58.0.0 – Draft<br>**Item:** Date · **Value:** 13 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-58-1)<br>**Item:** Parent documents · **Value:** BRD 11 (PB-FR-08 to PB-FR-11 suggestions and questions, PB-FR-19 to PB-FR-22 refine, lock, another option, arrange), BRD 31 (R-02 goal checks, R-04 goal after dream, R-07 approve suggestions, MAX_NEW_GOALS 5), [BRD 53](VMS_BRD_V53.0.0.md) (Approve / Edit / Remove, Approve all, existing plan folded, Things to fix), [BRD 56](VMS_BRD_V56.0.0.md) (dream clarity checks), [BRD 57](VMS_BRD_V57.0.0.md) (D-57-1: seven steps, Goals is step 3), BRD 9 (AI consent and allowance), BRD 23 (D-23-3)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 58.0.0 · **Change:** First draft. Looks closely at **step 3 of Build my plan**, where a clear dream becomes 2 to 5 goals: seeing the dream while choosing goals, writing a measure of done that works, fitting dates inside the dream, understanding AI suggestions (why each goal, what a stretch goal is), changing suggestions, ordering goals, checking that the goals together make the dream true, and removing safely. Builds on BRD 53 (approve and fold) and does not repeat it. It changes no plan rule level (R-02 Must for goal title, measure and date; R-04 Must for a goal after its dream; MAX_NEW_GOALS Should), no AI rule and no privacy rule · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has in step 3 of Build my plan: how easy it is to turn a dream into a few goals, how efficient and enjoyable that feels, and whether the goals together will really make the dream come true. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Does the user know what a good goal looks like and what each control does? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How quickly can they get to a set of approved goals, with or without AI? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does working with suggestions feel like a helpful partner, with nothing lost by mistake? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Do the goals, done together, make the dream true, with measures and dates that hold up later? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data exists. This BRD rests on:<br>- **A heuristic review as built** (13 Dec 2026): `GoalsStage.tsx`, `parts.tsx` (`ItemCard`, `RefineBar`, `AnswerQuestion`, `Prompts`, `DateField`), `draftModel.ts` (`goalFromSuggestion`, `emptyGoal`, `removeGoal`, `isReplaceable`), the goal suggestion shape (`GoalDraft` in `AiDrafts.java`: title, description, successCriteria, targetDate, priority, **reason**), the goal checks in `PlanRuleService.java`, and the `Goal` entity (has `moonshot`, has **no** sequence field). Each problem in §3.1 points at what the step does today.<br>- **BRD 53, 56 and 57 are assumed built first.**<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-58-7).<br>Assumption A-01: most dreams need 2 to 5 goals; about half of users ask for suggestions; users often accept a suggested goal's title but struggle to write or judge its measure of done. |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Usability test on today's step 3 (FR-58-20); dream strip, goal count, field names and hints, measure check, date fit (FR-58-01 to 05); without AI (FR-58-15) · **Why this order:** Baseline, then goals in view of the dream<br>**Phase:** 2 · **Content:** Why this goal, stretch, Keep, Change suggestions, waiting, rating, AI question (FR-58-06 to 10, 16, 17); draft `reason` (FR-58-18, part) · **Why this order:** Suggestions you understand<br>**Phase:** 3 · **Content:** Goal order with migration (FR-58-11, after Q-58-3); coverage check, remove with undo, existing goals (FR-58-12 to 14); phone (FR-58-19); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-58-20, 21) · **Why this order:** Goals that add up, then measure and release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | The sticky dream strip takes space on small screens · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** One line on a phone, expands on tap | 12.4 Risks | Risk recorded in V58 |
| `R-02` | Showing the AI's reason makes weak suggestions look convincing · **Likelihood:** Low · **Impact:** Medium · **Mitigation:** Labelled as AI; approval still required (R-07) | 12.4 Risks | Risk recorded in V58 |
| `R-03` | Users answer Yes to coverage without thinking · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** The question quotes their own success line | 12.4 Risks | Risk recorded in V58 |
| `R-04` | Goal order differs from what other pages show · **Likelihood:** Low · **Impact:** Low · **Mitigation:** All lists use the same order (FR-58-11); existing goals keep creation order | 12.4 Risks | Risk recorded in V58 |
| `R-05` | Cancel during suggestions still uses an AI request · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Say so in the line: "Cancelling still counts the request" (Q-58-6) | 12.4 Risks | Risk recorded in V58 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Rule levels, approval and AI rules unchanged (BR-58-02).<br>- Existing goals are shown, never changed, in the builder.<br>- No book text in the interface; hints and examples are original. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope and the goal order field · **Named person:** To be named (Q-58-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording, hints and examples · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Writes own goals** · **Goal:** Turn the dream into a few clear goals without AI · **What V58 gives them:** Dream strip, a guided goal card with examples, measure and date hints<br>**Persona:** **Uses suggestions** · **Goal:** Pick good goals and know why · **What V58 gives them:** Why line, stretch label, clear refine and keep<br>**Persona:** **Ambitious** · **Goal:** Aim higher where it makes sense · **What V58 gives them:** Explained stretch goal<br>**Persona:** **Checker** · **Goal:** Be sure nothing is missing · **What V58 gives them:** Coverage check against the dream's success<br>**Persona:** **Adding to a plan** · **Goal:** Add one more goal to an existing plan · **What V58 gives them:** Existing goals with measure, date and steps; numbered order |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

7 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-58-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-58-2` | Rename "Success criteria" to "How you'll know it's done" everywhere (goal form, drawer, exports)? · **Proposed answer:** Yes in the interface; Excel column name unchanged | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-58-3` | Add a goal order (`sequence_number`) used by the vision map and checklist? · **Proposed answer:** Yes, nullable, Should | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-58-4` | Show the coverage check when the dream has no success line? · **Proposed answer:** No; show "Add your dream's success line to check this" | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-58-5` | Should AI ever judge coverage? · **Proposed answer:** Not in V58 | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-58-6` | Does a cancelled suggestion count against the AI allowance? · **Proposed answer:** Yes if the request reached the AI; say so | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-58-7` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
