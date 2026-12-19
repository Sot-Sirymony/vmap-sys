# BRD detail – V57: Build my plan, step 2: inner blockers, looked at kindly and quickly (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V57 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | Step 2 asks the user, before they map their dream, to look at what might hold them back **inside** (gaps in knowledge, skill or money come later, on the steps). It shows the latest six-chain check, names at most two chains with a practice each, lists the user's own blockers, and ends with **I'm ready to plan** or **Skip for now**. The ideas are right and privacy is handled well. Using it is harder than it needs to be:<br>- **The check is somewhere else.** **Take the 2-minute check** opens the Assessment page and leaves Build my plan. That page then offers **Strengths and Gaps**, not a way back to the plan, so many users will not return to step 2.<br>- **The result is not explained.** A chain such as "Fear of failure" appears with no word on why: not the user's own score, not the statement they rated.<br>- **The tone can sting.** Chain names are blunt labels ("Giving up too soon", "Settling for average") shown as a verdict, with a disclaimer in small grey text at the bottom.<br>- **Practices point away from this dream and this page.** "Rewrite your top dream's success definition", "log one fear in your Journal": each link leaves the builder, and none is about the dream being planned.<br>- **Naming a blocker is a full form.** **Add as my blocker** opens a five-field form (blocker, how it shows up, practice, linked chain, dream) inside a list with Edit, Archive, No longer holds me back and Make it a daily habit.<br>- **The end is unclear.** **I'm ready to plan** and **Skip for now** both move on; nothing says what "ready" means, and the step never says its contents are private.<br>V57 fixes these in three phases: **the check in place** (inline six-statement check, explained results, kind tone), **one blocker, one practice** (quick capture, practice for this dream, practice as a habit), then **a clear, safe finish** (privacy line, honest end, fast path, phone, accessibility, close-out). |

## 2. Project Background

### Register of problem statements from the source BRDs

16 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Check · **What happens today:** **Take the 2-minute check** navigates to `/assessment`; the user leaves Build my plan · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-02` | **Where:** Check · **What happens today:** After the check, the Assessment page offers Strengths and Gaps and the fear journal, not a way back to the plan · **Quality hurt:** F, E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-03` | **Where:** Result · **What happens today:** "From your check on {date}" and up to two chain names; no score, no statement, no "why this one" · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-04` | **Where:** Result · **What happens today:** Chain names read as verdicts ("Fear of failure", "Giving up too soon"); the disclaimer is small grey text at the end · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-05` | **Where:** Result · **What happens today:** With a check but no chain at 3 or below: "None of the six chains holds you back much right now." and nothing else to do; the step still shows the full list and both buttons · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-06` | **Where:** Practice · **What happens today:** One fixed practice per chain, about "your top dream" or a page (Journal, Obstacles, Dreams, Today), never about the dream being planned · **Quality hurt:** U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-07` | **Where:** Practice · **What happens today:** **Open {page}** leaves the builder · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-08` | **Where:** Own blockers · **What happens today:** **Add as my blocker** opens a five-field form; two fields required (blocker, practice) · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-09` | **Where:** Own blockers · **What happens today:** The full management list (Active / Archived, Edit, Archive, No longer holds me back, Make it a daily habit, habit stop question) sits inside a planning step · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-10` | **Where:** Text · **What happens today:** The intro and the list's subtitle both explain that gaps go on the steps; three paragraphs before any action · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-11` | **Where:** Privacy · **What happens today:** Nothing on the step says that blockers are private (coach only with shared journals, never in the PDF, never sent to AI) · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-12` | **Where:** End · **What happens today:** **I'm ready to plan** and **Skip for now** both continue; "ready" is not explained; R-05 later warns only on Skip or nothing · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-13` | **Where:** Repeat use · **What happens today:** A user with a recent check and blockers already named for this dream still sees the whole step every time they build · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-14` | **Where:** Errors · **What happens today:** "Unable to load your check." with no Try again · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-15` | **Where:** Stage · **What happens today:** BRD 53 folds this into stage 1 as a panel; users and the method speak of it as a step of its own · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |
| `P-16` | **Where:** Phone · **What happens today:** Long single page: intro, alert, chains, list, form, disclaimer, two buttons · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V57 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Arrive · **Current state:** Three paragraphs, then an alert or result · **Future state (V57):** Title **What might hold you back inside?** and one line: "Two minutes, private to you. Gaps in skill or money come later, on the steps." Then the step's state<br>**Moment:** No or old check · **Current state:** Alert with a button that leaves the builder · **Future state (V57):** **The six statements in place**: "Rate each from 1 (not like me) to 5 (very like me)." Six rows of 1 to 5; **See my result** saves the check (same record as the Assessment page). **Not now** skips to the end<br>**Moment:** Result · **Current state:** Chain name, practice, date · **Future state (V57):** "From your check on {date}." Up to two chains, each as a card: a kind title (§8 FR-57-05), "You rated '{statement}' {score} of 5.", one practice **for this dream**, and **This is me** / **Not really**. Other chains folded under "Your other results"<br>**Moment:** Nothing low · **Current state:** "None of the six chains holds you back much" and the full step · **Future state (V57):** "Nothing stands out right now. Good." with **Continue** as the main action; own blockers still one tap away<br>**Moment:** Name a blocker · **Current state:** **Add as my blocker** → five-field form · **Future state (V57):** **This is me** saves a blocker for this dream with the chain, its kind title and the practice (both editable later); **Add my own** opens a two-field form (what holds you back, one small practice), with the rest under More<br>**Moment:** Practice · **Current state:** Generic, leaves the page · **Future state (V57):** Practice text that names this dream (e.g. "This week, do the first step of {dream} even if it might not work."), with **Make it a daily habit** (FR-68 limit) in place; links to other pages open in a new tab or come back here<br>**Moment:** Own list · **Current state:** Full management list · **Future state (V57):** **For this dream ({n})**: names and practices, each with Edit; "Manage all inner blockers" opens the Inner blockers page (new tab)<br>**Moment:** Privacy · **Current state:** Not said · **Future state (V57):** A line under the title: "Private. Your coach sees this only if you share your journals. Never in your plan PDF. Never sent to AI."<br>**Moment:** Finish · **Current state:** I'm ready to plan / Skip for now · **Future state (V57):** **Continue to goals** (records Looked); **Skip for now** (records Skipped, R-05 warns later as today). A line under the buttons says what each means<br>**Moment:** Return visit · **Current state:** Whole step again · **Future state (V57):** With a check under 90 days and at least one blocker or a Looked choice for this dream: "You looked at this on {date}. Nothing changed?" with **Continue** and **Look again** |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** AI-written practices for this dream · **Why it was deleted:** D-34-12; needs consent and a decision on Q-34-2 · **Can come back if:** Q-34-2 is answered yes<br>**Candidate:** A longer, deeper check · **Why it was deleted:** Two minutes is the promise; depth lives on the Assessment page · **Can come back if:** Users ask for more detail<br>**Candidate:** A score chart in the step · **Why it was deleted:** Two named chains with their statement say enough; a chart invites comparison and worry · **Can come back if:** –<br>**Candidate:** Make step 2 required · **Why it was deleted:** The user decides (R-05 Should, D-31-7) · **Can come back if:** –<br>**Candidate:** Turn a blocker into a plan step · **Why it was deleted:** Breaks BRD 36; a habit is the right home for a practice · **Can come back if:** –<br>**Candidate:** Keep BRD 53's panel in stage 1 · **Why it was deleted:** Users and the method treat it as a step (D-57-1) · **Can come back if:** Test users find two steps too many (Q-57-2)<br>Kept, but **simplified**: up to two chains shown (as today); the other four folded. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | Users complete step 2 without leaving Build my plan · **Measured by:** Test task (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | Users understand why a chain is named for them · **Measured by:** Test question (KPI-02) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | The step feels kind and safe · **Measured by:** Post-task rating (KPI-03), SUS (KPI-04) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | More plans start with one named blocker and a practice · **Measured by:** Database counts (KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-05` | Returning users pass the step in seconds when nothing changed · **Measured by:** Test time (KPI-06) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Test users who complete step 2 (check and result) without leaving Build my plan · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Test users who can say why a chain was named for them · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Average "how did this feel?" (1 to 5) across step 2 tasks · **Source:** Usability test · **Proposed target:** 4 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | System Usability Scale (SUS) for step 2 · **Source:** Usability test · **Proposed target:** 80 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | Plans added with at least one active inner blocker for the dream · **Source:** Database counts · **Proposed target:** Double the baseline after 8 weeks | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Time to pass step 2 on a return visit with nothing changed · **Source:** Usability test · **Proposed target:** Under 10 seconds | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V57 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines from the phase 1 test and from totals a developer counts on the database (no blocker text, D-23-3, D-34-11). Targets are proposals (Q-57-7). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - Step 2 of Build my plan (**Inner blockers**): its place in the stepper, intro, the six-statement check taken in place, the result, chain wording, practices, quick capture of one blocker, practice as a habit, the user's blockers for this dream, the privacy line, the end of the step, the fast path, errors, phone and accessibility, English and Khmer wording.<br>- A way back to the builder from the Assessment page when the check is started there from step 2. |
| 4. Scope › 4.2 Out of scope | Removed under step 2 of the method (see §7.6):<br>- AI on inner blockers or practices (D-34-12; Q-34-2 stays open).<br>- Changing the six chains, their statements or the 1-to-5 scale.<br>- Making step 2 required (R-05 stays a Should).<br>- Turning inner blockers into steps or obstacles (BRD 36: they are about the person, not the plan).<br>- The full blocker management (weekly check-ins, archive, history): stays on the Inner blockers page.<br>Unchanged: privacy (D-34-11), at most 10 active blockers, at most three habits (FR-68), blockers linked to the draft's dream (D-34-8), never diagnose (D-31-7), D-23-3. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

7 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | Users reach step 2 as described in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | The check endpoint used by the Assessment page can be called from the builder with the same request | 12.1 Assumptions | Assumption recorded |
| `A-03` | The existing blocker-to-habit link (BRD 34) can be called from the step | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | BRD 53 built, with D-57-1 applied to its stage list | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Product owner agreement to D-57-1 (amending BRD 53) before phase 1 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Design and Khmer reviewers for tone (NFR-57-04) | 12.3 Dependencies | Dependency recorded |
| `DEP-04` | Five test participants, phases 1 and 3 | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

23 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-57-01` | **D-57-1, a step of its own**: Build my plan has seven steps: Your dream, **Inner blockers**, Goals, Steps, Tasks, When, Check and add. This amends BRD 53 FR-53-01 (stage list) and FR-53-07 (panel). The INNER stage value and `?stage=INNER` keep opening this step. Its stepper mark: Done (Looked), Skipped, or To do · **Serves:** E · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-02` | **Intro**: title "What might hold you back inside?" and one line "Two minutes, private to you. Gaps in skill or money come later, on the steps." The separate list subtitle repeating this is removed · **Serves:** E · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-03` | **Privacy line** under the intro: "Private. Your coach sees this only if you share your journals. Never in your plan PDF. Never sent to AI." (states D-34-11 and D-34-12; wording reviewed by the Khmer reviewer) · **Serves:** P · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-04` | **Check in place**: with no check or one older than 90 days, the six statements of `CHAINS` show in the step with a 1-to-5 choice each ("1 = not like me, 5 = very like me"), and **See my result** saves through the existing check endpoint (`saveChainAssessment`), the same record the Assessment page shows. **Not now** moves to the end of the step. An old check shows its date and **Take it again** · **Serves:** F · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-05` | **Kind chain titles** (display only; chain keys and stored labels unchanged): Settling for average → "Aiming lower than you could"; Fear of failure → "Holding back in case it fails"; Avoiding criticism → "Worrying what others will say"; Misplaced priorities → "Time going to the loudest things"; Giving up too soon → "Stopping when progress is slow"; Unclear vision → "Not yet sure what you want". Final wording with the design and Khmer reviewers (Q-57-4) · **Serves:** P · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-06` | **Explained result**: each named chain (rule unchanged: scores 3 or less, lowest first, at most two) shows "You rated '{statement}' {score} of 5." The other chains fold under "Your other results" with their score. Nothing low: "Nothing stands out right now. Good." with Continue as the main action · **Serves:** E · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-07` | **Practice for this dream**: each chain's practice is a template that names the dream being planned (no AI), e.g. Fear: "This week, do one small part of '{dream}' even if it might not work, and note what happened."; Vision: "Read the success line of '{dream}' and make it something you could check."; Priorities: "Give '{dream}' one protected half-hour this week." Original wording for all six; the old practice stays as the habit text default · **Serves:** U · **BR:** 13 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-08` | **This is me / Not really**: **This is me** saves an inner blocker for this dream (D-34-8) with the chain, its kind title as the blocker and the practice; it shows as saved with **Edit** and **Undo**. **Not really** folds the card ("OK, not this one"). The 10-active limit message is shown in place when reached · **Serves:** F · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-09` | **Add my own**: a short form with **What holds you back?** and **One small practice** (both required, as today); **More** opens how it shows up and linked chain; dream is fixed to this dream · **Serves:** F · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-10` | **Make it a daily habit**: on each saved blocker in the step, one tap creates a habit from its practice (existing IB habit link, FR-68 limit of three with the habits page's message in place) and shows "Added to Today's habits." with Undo · **Serves:** U · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-11` | **For this dream ({n})**: a compact list of this dream's and all-dreams' active blockers (name and practice, Edit); archive, history and check-ins stay on the Inner blockers page, linked as "Manage all inner blockers" (opens in a new tab) · **Serves:** E · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-12` | **Links keep the user in the builder**: links to other pages (Journal, Inner blockers page, Assessment) open in a new tab. When the Assessment page is opened with `?from=build&dreamId={id}`, it shows **Back to your plan** after saving · **Serves:** F · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-13` | **End of the step**: **Continue to goals** (records Looked, the old READY) and **Skip for now** (records Skipped). Under them: "Continue: you have looked at this. Skip: you can come back from the stepper; your plan check will remind you once." R-05 unchanged · **Serves:** E · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-14` | **Fast path**: with a check under 90 days and either a blocker for this dream or a Looked choice in an earlier draft for this dream, the step opens on "You looked at this on {date}." with the named blockers (names only) and **Continue** / **Look again** · **Serves:** F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-15` | **Errors**: a failed load shows **Try again** in place; a failed save of the check keeps the ratings and shows Try again · **Serves:** P · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-16` | **Phone (below 600 px)**: one statement per row with five large choices (44 px); chain cards full width; Continue / Skip sticky at the bottom; the privacy line stays visible above the check · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-17` | **API**: no new endpoints; the draft's `innerBlockers` values READY and SKIPPED are shown as Looked and Skipped; the Assessment page accepts `from` and `dreamId` query values for the return link; the stage list change follows BRD 53 FR-53-20 with INNER kept · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-18` | **Usability test**: `docs/UX_TEST_PLAN_STEP2.md`, five tasks (take the check and say why a chain was named; save one blocker with a practice for this dream; make it a daily habit; skip the step and find it again; return a week later and pass the step), five users before (phase 1) and after (phase 3), with a 1-to-5 "how did this feel?" after each task · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-57-19` | Docs: `UAT_V57.md`, user guide (Build my plan, Inner blockers step), CHANGELOG (including the BRD 53 amendment), `km-review-v57.csv` (kind titles, practices, privacy line) · **Priority:** Must | 8. Functional requirements | Built |
| `US-57-01` | Take the check without leaving (First look) | 10. User stories and acceptance criteria | Built |
| `US-57-02` | Name one blocker and one practice (Doer) | US-57-01 – Take the check without leaving | Built |
| `US-57-03` | Feel safe (Wary) | US-57-02 – Name one blocker and one practice | Built |
| `US-57-04` | Return quickly (Returning planner) | US-57-03 – Feel safe | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

13 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-57-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about the user | 7.1 Step 1 – Question every requirement | Built |
| `BR-57-02` | No change alters privacy (D-34-11), adds AI (D-34-12), diagnoses (D-31-7), or makes the step required (R-05 Should) · **Requested by:** Product owner · **Why:** Trust | 7.1 Step 1 – Question every requirement | Built |
| `BR-57-03` | Step 2 is tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-57-04` | Inner blockers keep a step of their own in Build my plan (D-57-1) · **Requested by:** Product owner (this request) · **Why:** P-15 | 7.1 Step 1 – Question every requirement | Built |
| `BR-57-05` | Remove the need to leave Build my plan to take the check · **Requested by:** Planner · **Why:** P-01, P-02 | 7.2 Step 2 – Delete | Built |
| `BR-57-06` | Remove the full management list from the step · **Requested by:** Design reviewer · **Why:** P-09 | 7.2 Step 2 – Delete | Built |
| `BR-57-07` | Remove the repeated explanation of gaps vs blockers · **Requested by:** Design reviewer · **Why:** P-10 | 7.2 Step 2 – Delete | Built |
| `BR-57-08` | Naming a blocker takes one tap from a result, or two short fields · **Requested by:** Planner · **Why:** P-08 | 7.3 Step 3 – Simplify | Built |
| `BR-57-09` | Each result explains itself with the user's own score and statement · **Requested by:** Planner · **Why:** P-03 | 7.3 Step 3 – Simplify | Built |
| `BR-57-10` | Words are kind and hopeful; privacy is said plainly at the top · **Requested by:** Design reviewer · **Why:** P-04, P-11 | 7.3 Step 3 – Simplify | Built |
| `BR-57-11` | A returning user with nothing new passes the step in one tap · **Requested by:** Planner · **Why:** P-13 | 7.4 Step 4 – Accelerate | Built |
| `BR-57-12` | A practice becomes a daily habit in one tap · **Requested by:** Planner · **Why:** P-06 | 7.4 Step 4 – Accelerate | Built |
| `BR-57-13` | Practices name the dream being planned, from a template per chain (no AI) · **Requested by:** Planner · **Why:** P-06 | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the step 2 UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-57-01` | **Area:** Performance · **Requirement:** The step opens in under 500 ms with the latest check and blockers; saving the check or a blocker in under 500 ms | 9. Non-functional requirements | Built |
| `NFR-57-02` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Each statement is a radio group with its statement as the label; results are text, never colour alone; saves and Undo are announced | 9. Non-functional requirements | Built |
| `NFR-57-03` | **Area:** Privacy · **Requirement:** D-34-11 and D-34-12 unchanged: no inner blocker text in AI requests, the plan PDF, reports or admin views; coach only with shared journals; the check result stays private as today | 9. Non-functional requirements | Built |
| `NFR-57-04` | **Area:** Tone · **Requirement:** Every string in the step is reviewed by the design reviewer for kind, non-diagnostic wording, and by the Khmer reviewer in Khmer (D-31-7) | 9. Non-functional requirements | Built |
| `NFR-57-05` | **Area:** Security · **Requirement:** Endpoints used are user-scoped (404 otherwise) and in the access sweep | 9. Non-functional requirements | Built |
| `NFR-57-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

14 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-57-01` | **Given:** No check yet · **When:** I open step 2 · **Then:** The six statements with 1 to 5 choices are in the step; no page change | US-57-01 – Take the check without leaving | Built; UAT result not recorded |
| `AC-57-02` | **Given:** I rate all six and choose See my result · **Then:** The check is saved (the Assessment page shows it too) and the result appears in the step | US-57-01 – Take the check without leaving | Built; UAT result not recorded |
| `AC-57-03` | **Given:** I rated "I try things even when they might not work" 2 · **When:** I read the result · **Then:** "Holding back in case it fails" with "You rated '…' 2 of 5." and a practice naming my dream | US-57-01 – Take the check without leaving | Built; UAT result not recorded |
| `AC-57-04` | **Given:** All scores 4 or 5 · **When:** I see the result · **Then:** "Nothing stands out right now. Good." with Continue | US-57-01 – Take the check without leaving | Built; UAT result not recorded |
| `AC-57-05` | **Given:** A named chain · **When:** I choose This is me · **Then:** A blocker for this dream is saved with the kind title and practice; Edit and Undo show | US-57-02 – Name one blocker and one practice | Built; UAT result not recorded |
| `AC-57-06` | **Given:** That blocker · **When:** I choose Make it a daily habit · **Then:** A habit is created; "Added to Today's habits." with Undo | US-57-02 – Name one blocker and one practice | Built; UAT result not recorded |
| `AC-57-07` | **Given:** Three habits already · **When:** I choose Make it a daily habit · **Then:** The habits limit message shows in place; nothing is created | US-57-02 – Name one blocker and one practice | Built; UAT result not recorded |
| `AC-57-08` | **Given:** I choose Add my own · **Then:** Two fields; More shows the others; dream fixed to this dream | US-57-02 – Name one blocker and one practice | Built; UAT result not recorded |
| `AC-57-09` | **Given:** I open step 2 · **Then:** The privacy line is under the title, before any question | US-57-03 – Feel safe | Built; UAT result not recorded |
| `AC-57-10` | **Given:** I choose Skip for now · **Then:** Goals opens; the step's mark says Skipped; Check and add shows R-05 once, as today | US-57-03 – Feel safe | Built; UAT result not recorded |
| `AC-57-11` | **Given:** A check 20 days old and one blocker for this dream · **When:** I open step 2 · **Then:** "You looked at this on {date}." with the blocker's name, Continue and Look again | US-57-04 – Return quickly | Built; UAT result not recorded |
| `AC-57-12` | **Given:** I start the check on the Assessment page from step 2 · **When:** I save it · **Then:** Back to your plan returns to step 2 with the new result | US-57-04 – Return quickly | Built; UAT result not recorded |
| `AC-57-13` | **Given:** An old draft at stage INNER, or `?stage=INNER` · **When:** I open it · **Then:** Step 2 opens | US-57-04 – Return quickly | Built; UAT result not recorded |
| `AC-57-14` | **Given:** A 360 px screen · **When:** I rate the six statements · **Then:** Large choices; no sideways scroll; Continue and Skip stay visible | US-57-04 – Return quickly | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 13, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – **Build my plan, step 2 (inner blockers)** user experience<br>**Item:** Version · **Value:** 57.0.0 – Draft<br>**Item:** Date · **Value:** 13 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-57-1)<br>**Item:** Parent documents · **Value:** BRD 31 (stage 3 Inner blockers, DC-FR-19 to DC-FR-23, D-31-7: never diagnose, no AI, Ready or Skip), BRD 34 (own inner blockers, IB-FR-01 to IB-FR-13, D-34-8 linked to the draft's dream, D-34-11 private by default, D-34-12 no AI, at most 10 active), BRD 36 (inner blockers are about the person; gaps go on steps), [BRD 53](VMS_BRD_V53.0.0.md) (Build my plan UX: FR-53-07 inner blockers as a panel of stage 1), [BRD 56](VMS_BRD_V56.0.0.md) (stage 1 clarity), BRD 8 (FR-68 habits, at most three), BRD 23 (D-23-3)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 57.0.0 · **Change:** First draft. Looks closely at **step 2 of Build my plan**, where the user looks at what might hold them back inside before mapping the dream: the six-chain check, the chains named for this dream, the practice for each, the user's own blockers, and the choice to go on. **Amends BRD 53:** BRD 53 FR-53-07 folded this into stage 1 as a panel; V57 keeps it as its **own short step 2** (D-57-1), because users and the method treat it as a step, and adds a fast path so it costs seconds when nothing has changed. It changes no privacy rule (D-34-11), adds no AI (D-34-12), and keeps R-05 a Should · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has in step 2 of Build my plan: how easy it is to look honestly at what holds them back, how quick and safe that feels, and whether it actually helps them follow the plan they are about to make. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Does the user understand what this step is for, what their result means, and what to do next? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** Can they take the check, name a blocker and move on without leaving Build my plan? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does it feel kind, private and hopeful, not like a test they failed? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Does it leave them with one small practice that supports this dream's plan? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data exists. This BRD rests on:<br>- **A heuristic review as built** (13 Dec 2026): `InnerStage.tsx` (`chainsToWatch`: scores of 3 or less, at most two; a check older than 90 days is offered again), `utils/chains.ts` (six chains, six statements scored 1 to 5), `utils/assessmentContent.ts` (one practice and one page per chain), `InnerBlockerList.tsx` and `InnerBlockerForm.tsx` (own blockers: name, how it shows up, practice, linked chain, dream), `AssessmentPage.tsx` (where the check is taken), and R-05 in `PlanRuleService.java` (INNER_SKIPPED, Should). Each problem in §3.1 points at what the step does today.<br>- **BRD 53 and 56 are assumed built first**, except where D-57-1 amends BRD 53.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-57-7).<br>Assumption A-01: about half of users have no recent check when they reach step 2; most have 0 or 1 own blockers; many feel unsure or a little exposed when asked what holds them back. |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Usability test on today's step 2 (FR-57-18); step of its own (FR-57-01); intro, privacy line (FR-57-02, 03); check in place, kind titles, explained result (FR-57-04 to 06); errors (FR-57-15); Assessment return link (FR-57-12, part) · **Why this order:** Baseline, then the check in place<br>**Phase:** 2 · **Content:** Practice for this dream, This is me, Add my own, daily habit, For this dream list (FR-57-07 to 11); links in new tabs (FR-57-12) · **Why this order:** One blocker, one practice<br>**Phase:** 3 · **Content:** End of the step, fast path (FR-57-13, 14); phone (FR-57-16); API notes (FR-57-17); second test; UAT, Khmer, user guide, CHANGELOG (FR-57-18, 19) · **Why this order:** A clear, safe finish, then measure and release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Seven steps feel long again (BRD 53 aimed for six) · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Fast path; step 2 takes seconds when nothing changed; Q-57-2 | 12.4 Risks | Risk recorded in V57 |
| `R-02` | Kind titles soften the message too much · **Likelihood:** Low · **Impact:** Low · **Mitigation:** The user's own statement and score sit under each title | 12.4 Risks | Risk recorded in V57 |
| `R-03` | Showing scores worries some users · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** Only the two named chains show a score up front; the rest folded; privacy line; never "bad" or red | 12.4 Risks | Risk recorded in V57 |
| `R-04` | One-tap This is me saves blockers the user did not mean · **Likelihood:** Low · **Impact:** Low · **Mitigation:** Undo, Edit, and the Inner blockers page to archive | 12.4 Risks | Risk recorded in V57 |
| `R-05` | Practices naming the dream read oddly for long titles · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Quote the dream's short title; Khmer review of templates | 12.4 Risks | Risk recorded in V57 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Privacy, no AI, no diagnosis, R-05 Should (BR-57-02).<br>- Chains, statements and scale unchanged; kind titles are display text only.<br>- No book text in the interface; titles and practices are original. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope and D-57-1 · **Named person:** To be named (Q-57-1)<br>**Role:** Design reviewer · **Interest:** Screens, tone, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording; kind tone in Khmer · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **First look** (no check yet) · **Goal:** Understand what holds them back, quickly · **What V57 gives them:** Six statements in place, a result in their own scores<br>**Persona:** **Wary** · **Goal:** Not feel judged or exposed · **What V57 gives them:** Kind chain wording, a clear privacy line, Skip without guilt<br>**Persona:** **Doer** · **Goal:** One thing to do that helps this dream · **What V57 gives them:** One practice about this dream, one tap to make it a habit<br>**Persona:** **Returning planner** · **Goal:** Not repeat what they did last month · **What V57 gives them:** Fast path: "Nothing changed? Continue."<br>**Persona:** **Coach** · **Goal:** Unchanged · **What V57 gives them:** Sees blockers only when journals are shared (D-34-11) |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

7 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-57-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-57-2` | Agree D-57-1: inner blockers stay a step of their own (seven steps), amending BRD 53? · **Proposed answer:** Yes | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-57-3` | Should the check in the step count as the user's check on the Assessment page (one record)? · **Proposed answer:** Yes, same record | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-57-4` | Are the six kind titles right in English and Khmer? · **Proposed answer:** Design and Khmer reviewers to confirm | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-57-5` | Should a blocker from a chain default to this dream or to all dreams? · **Proposed answer:** This dream (D-34-8) | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-57-6` | Should the fast path also need the user's last check to name no new low chain? · **Proposed answer:** Yes; a new low chain opens the full step | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-57-7` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
