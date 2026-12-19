# BRD detail – V46: Streamline: an easier, faster, clearer review (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V46 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | Streamline works. Its rules are sound and its AI help is broad. But doing a review is harder than it needs to be:<br>- An **open review is easy to lose**. On the Streamline page it sits below AI picks, rule cards and the results card.<br>- **Starting is one click with no preview**. A goal's menu creates the review at once. A wrong click can only be undone with **Abandon**, which then counts as an abandoned review in the V45 report.<br>- **The user cannot see what is left in a stage.** Stage 1 shows no "answered so far" count. The user finds the gaps only by pressing **Done, next stage** and reading a list of codes in an error at the top of the panel.<br>- **Stage 1 is heavy**: four fields and a tick box for every step and task, saved silently when the field loses focus.<br>- **The same words mean two things.** The stage button **Not needed…** (skip a stage) sits on the same page as the verdict **Not needed** (cut an item).<br>- **Finishing is flat.** The summary appears, but there is no clear next action, and the way back goes to the Streamline list, not to the goal the user came from.<br>V46 fixes these in three phases: **find and finish**, **move through a stage**, then **phone, accessibility and close-out**. Every stage rule stays as it is: the hard stage lock (D-27-3), named owners (BR-45-03), counts not percentages (D-27-5), AI as suggestion only (D-30-1). |

## 2. Project Background

### Register of problem statements from the source BRDs

17 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Streamline page · **What happens today:** Order: AI picks → rule cards → results → reviews list. Open and finished reviews are mixed in one list. Nothing says "continue" · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-02` | **Where:** Goal, step and Vision Map menus · **What happens today:** **Streamline** creates the review at once (`/streamline/new` starts it on load). No preview of how many items or how long it takes · **Quality hurt:** P, E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-03` | **Where:** Start, when a review is already open · **What happens today:** The error "This already has an open Streamline review. Finish or abandon it first." The user must go and find it · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-04` | **Where:** A review started by mistake · **What happens today:** The only way out is **Abandon**. It stays in the list and counts as abandoned in the V45 report, which skews KPI-02 · **Quality hurt:** P, U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-05` | **Where:** Every stage · **What happens today:** No count of what is done and what is left. **Done, next stage** is the only check · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-06` | **Where:** Stage completion refused · **What happens today:** The reason (for example "Answer who asked for it … for: T-003, T-007, S-002") appears near the top of the stage panel, between the AI panel and the items, far from the button and from the rows named · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-07` | **Where:** Stage 1 · **What happens today:** Each row has source, name, why, verdict and (V45) a role tick box. 30 items means 120+ controls. Bulk answer needs ticking rows first · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-08` | **Where:** Stage 1 · **What happens today:** Choosing **Myself** still needs a typed name ("Me") or the stage cannot finish · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-09` | **Where:** Stage 1 to 5 · **What happens today:** Fields save on blur with no "Saved" sign; a failure shows at the top of the panel · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-10` | **Where:** Stage panel · **What happens today:** The AI panel loads by itself (D-30-5) and sits above the items. On a phone the user scrolls past it before seeing any item · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-11` | **Where:** Stage panel · **What happens today:** The intro and two prompts show in full on every visit, also for experienced users · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-12` | **Where:** Wording · **What happens today:** **Not needed…** (skip stage) vs verdict **Not needed**; "Median days from start to done", "Shorten the loop", "Batch", "Merge into", "Abandon" · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-13` | **Where:** Stage 4 with no finished tasks · **What happens today:** Shows "Not enough finished tasks yet" with nothing else to do; the user must invent a skip reason · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-14` | **Where:** After stage 5 · **What happens today:** The summary appears above the stage 5 panel. No "what next"; **All reviews** goes to the Streamline list, not back to the goal · **Quality hurt:** U, F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-15` | **Where:** Phone (360 px) · **What happens today:** The five-stage stepper scrolls sideways · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-16` | **Where:** Empty Streamline page · **What happens today:** "Open a goal or step and choose Streamline" sends the user away to start · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |
| `P-17` | **Where:** Leaving mid-review · **What happens today:** Nothing tells the user their answers are kept and they can come back · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V46 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Find · **Current state (V45):** Open reviews mixed into one list below suggestions · **Future state (V46):** **Continue** card at the top for each open review, with its stage and what is left<br>**Moment:** Start · **Current state (V45):** One click creates the review · **Future state (V46):** A **preview**: anchor, steps, tasks, estimated hours, "about N minutes", then **Start**. If a review is already open: **Continue it**<br>**Moment:** Wrong start · **Current state (V45):** Abandon; counts as abandoned · **Future state (V46):** **Cancel** while nothing has been changed; not shown in lists, not counted as abandoned<br>**Moment:** In a stage · **Current state (V45):** No count; Done is the only check · **Future state (V46):** "**12 of 30 answered**", a **Show what's left** filter, and the reason next to the Done button<br>**Moment:** Stage 1 row · **Current state (V45):** Source, name, why, verdict, tick box · **Future state (V46):** Verdict first; name only when needed; **Myself** fills itself; "why" under **Add a reason**<br>**Moment:** Saving · **Current state (V45):** Silent · **Future state (V46):** "Saving…" then "Saved" for the page; a failure shows on the row<br>**Moment:** AI panel · **Current state (V45):** Open above the items · **Future state (V46):** One line ("6 suggestions · Show") above the items; open state kept for the session<br>**Moment:** Tips · **Current state (V45):** Always open · **Future state (V46):** Open on a user's first review, collapsed after<br>**Moment:** Skip a stage · **Current state (V45):** **Not needed…** · **Future state (V46):** **Skip this stage…** (reason still required)<br>**Moment:** Stage 4, no data · **Current state (V45):** A note · **Future state (V46):** The note, plus **Skip this stage** with a suggested reason the user can edit<br>**Moment:** Finish · **Current state (V45):** Summary above stage 5 · **Future state (V46):** A **finish screen**: summary first, then **Open the goal**, **Streamline another** (top suggestion), **See all reviews**<br>**Moment:** Phone · **Current state (V45):** Sideways stepper · **Future state (V46):** "Stage 2 of 5: Delete" with previous and next |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Guided tour or walkthrough · **Why it was deleted:** The stage intro already explains each stage; a tour adds screens, not clarity. V45 deleted it for the same reason · **Can come back if:** The usability test shows first-time users stuck before stage 1<br>**Candidate:** Celebration on finish (confetti, badges) · **Why it was deleted:** No user asked; conflicts with a calm tone · **Can come back if:** Users ask for it<br>**Candidate:** Default answers in stage 1 ("Myself · Needed" for all) · **Why it was deleted:** Would let users skip the questioning (BR-46-02). Bulk answer already exists · **Can come back if:** Never; it defeats stage 1<br>**Candidate:** Turn off the stage lock for experienced users · **Why it was deleted:** Breaks D-27-3 · **Can come back if:** The product owner reopens D-27-3<br>**Candidate:** Keyboard shortcuts for verdicts · **Why it was deleted:** No request; buttons and Tab already work · **Can come back if:** The test shows keyboard users are slow<br>**Candidate:** A separate "quick review" mode · **Why it was deleted:** Two flows to learn and test; the compact row gives the speed · **Can come back if:** KPI-03 misses its target after V46<br>**Candidate:** Sidebar badge with open reviews · **Why it was deleted:** The Dashboard already shows open reviews; the continue card covers the Streamline page · **Can come back if:** Users miss open reviews after V46<br>**Candidate:** Visual redesign · **Why it was deleted:** Interface styles (BRD 26, 41) already apply; this is about flow, not look · **Can come back if:** –<br>Kept, but **simplified**: the start preview shows counts and one time estimate, no charts and no item list. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | More started reviews get finished · **Measured by:** Completion rate (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | A review takes less of the user's time · **Measured by:** Median days from start to finish; stage 1 time in the usability test (KPI-02, KPI-03) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | Fewer dead ends and surprises · **Measured by:** Refused stage completions per review; reviews cancelled vs abandoned (KPI-04, KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | First-time users finish without help · **Measured by:** Usability test task success and SUS score (KPI-06, KPI-07) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Completed ÷ started reviews (cancelled left out) · **Source:** V45 report · **Proposed target:** +15 points against the 30-day baseline | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Median days from start to finish · **Source:** V46 report count · **Proposed target:** 25% lower than baseline | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Time to answer stage 1 for a 20-item step · **Source:** Usability test · **Proposed target:** Under 5 minutes for 4 of 5 users | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | Refused stage completions per completed review · **Source:** V46 report count · **Proposed target:** Under 0.5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | Share of ended-early reviews that are cancels rather than abandons · **Source:** V46 report count · **Proposed target:** Watch only; explains KPI-01 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Usability test: users who finish a first review without help · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | System Usability Scale (SUS) · **Source:** Usability test · **Proposed target:** 75 or more (68 is the usual average) | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-08` | V46 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT script, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines come from the phase 1 usability test and the first 30 days of the V45 report. Targets are proposals (Q-46-4). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - The Streamline page, the start flow, the review page, the five stage panels, the AI panel's placement, the summary and the way back.<br>- Plain wording for Streamline labels, in English and Khmer.<br>- Phone layout of the review page.<br>- Three UX counts added to the V45 report, and one usability test before and after. |
| 4. Scope › 4.2 Out of scope (removed under step 2, see §7.6) | - Any change to stage rules, the stage order or what a stage requires.<br>- New AI features or new automation.<br>- A guided tour, animations, celebrations or badges.<br>- Keyboard shortcuts for verdicts.<br>- Changes to the coach view beyond what the shared components bring. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

7 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | The main user is the Planner (§1.2), mostly on a laptop | 12.1 Assumptions | Assumption recorded |
| `A-02` | Five test users find most usability problems in a flow this size; the test is moderated by the design reviewer | 12.1 Assumptions | Assumption recorded |
| `A-03` | "About N minutes" can be estimated from the item count (Q-46-2); it is shown as a rough guide, never a promise | 12.1 Assumptions | Assumption recorded |
| `A-04` | Filling the owner with the user's own name for Myself does not weaken stage 1: the user still chooses the source and verdict | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | V45 deployed (origin, report) before the phase 1 baseline | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Five test participants and a design reviewer for phases 1 and 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Khmer reviewer for the renamed labels | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

30 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-46-01` | **Continue card**: at the top of the Streamline page, one card per open review: anchor title, "Stage N of 5: name", what is left in that stage, **Continue**. Finished and abandoned reviews follow under **Past reviews** · **Serves:** E, F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-02` | **Start preview**: the goal, step and Vision Map menus, rule cards, AI picks, the nudge and the monthly link open a preview: anchor, open steps, open tasks, estimated hours, "about N minutes" (Q-46-2), a one-line explanation of the five stages, **Start review** and **Not now**. The origin (V45) is recorded only when Start is pressed · **Serves:** P, E · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-03` | **Already open**: the preview of an anchor with an open review says so and offers **Continue review**. The start endpoint returns the open review's id with its refusal, so the screen never shows a dead end · **Serves:** E, F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-04` | **Cancel**: while no item has been answered, decided or changed and no stage is done, the review page offers **Cancel this review** (one confirm). Status becomes Cancelled; it is hidden from lists, cards and counts, kept in the database (BR-12) · **Serves:** P, U · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-05` | **Stage progress**: each stage shows a count of items handled ("12 of 30 answered", "8 of 11 decided") from the server's own completion rule, so the screen and the rule never disagree · **Serves:** E, F · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-06` | **Show what's left**: one switch filters the stage to items still needing an answer or decision. When the user presses Done with items left, the stage stays, the filter turns on, and the reason shows **next to the button** and the first item gets focus · **Serves:** E, F, P · **BR:** 9, 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-07` | **Compact stage 1 row**: verdict (Needed / Not sure / Not needed) first, then source. The name field appears only when the source needs a person (V45) and shows the role tick box under it. "Why is it needed?" sits under **Add a reason**, open when it already has text · **Serves:** F · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-08` | **Myself fills itself**: choosing Myself saves the owner as the user's own name. The server does this, so bulk answers and AI drafts behave the same · **Serves:** F · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-09` | **Save state**: a page-level status says "Saving…", then "All changes saved", announced politely to screen readers. A failed save shows its message on the row, keeps the typed value and offers **Try again** · **Serves:** P · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-10` | **AI panel collapsed**: one line above the items ("6 suggestions for this stage · Show"); expanding it shows the panel as today. Loading still happens by itself (D-30-5). The choice is kept for the browser session · **Serves:** F · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-11` | **Tips collapsed**: the stage intro line always shows; the two prompts sit under **Tips**, open on a user's first review and closed once they have one completed review · **Serves:** F · **BR:** 12 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-46-12` | **Skip this stage**: the stage action is renamed; the dialog and the stage's state say "Skipped: {reason}". The data value stays `NOT_NEEDED` · **Serves:** E · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-13` | **Stage 4 with no data**: when no task has a start-to-done time, the stage says why and offers **Skip this stage** with the editable reason "Not enough finished tasks to measure yet" · **Serves:** E · **BR:** 10 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-46-14` | **Finish screen**: after stage 5, the page shows the summary first, then **Open the goal** (or step), **Streamline another** (the top rule card, if any) and **See all reviews**. Stage details sit under **See what you did in each stage** · **Serves:** U, F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-15` | **Plain words** (English and Khmer): "Median days from start to done" → "Usual days from start to done"; "Shorten the loop" → "Get feedback earlier"; "Batch" → "Do similar tasks together"; "Merge into" → "Combine with"; "Abandon" → "Stop this review"; "Not needed…" → "Skip this stage…". Data values do not change · **Serves:** E, P · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-16` | **Way back**: the review page shows a link to its goal or step ("Goal G-003: Save a deposit") as well as **All reviews** · **Serves:** F · **BR:** 11 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-46-17` | **Phone layout**: below 600 px the stepper becomes "Stage 2 of 5: Delete" with previous and next buttons and the stage list in a menu. Locked stages still show as locked · **Serves:** E · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-18` | **Start from the Streamline page**: the empty state and the page header offer **Choose a goal or step**, a searchable list of the user's open goals and steps, which opens the preview · **Serves:** F · **BR:** 11 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-46-19` | **Reassurance**: under the stage header, one line: "Your answers are saved as you go. You can leave and come back." Shown until the user's first completed review · **Serves:** P · **BR:** 9 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-46-20` | **Report counts** (V45 report, same privacy rules): median days from start to finish of completed reviews, refused stage completions per completed review, and reviews cancelled. Cancelled reviews are left out of started and abandoned · **Serves:** U · **BR:** 13 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-21` | **Usability test**: a script (`docs/UX_TEST_STREAMLINE.md`) with five tasks, run with five users on the current screens (phase 1) and on V46 (phase 3), recording task success, time and SUS · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-46-22` | Docs: `UAT_STREAMLINE.md` gains the V46 cases; user guide, API, CHANGELOG, `km-review-v46.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-46-01` | Pick up where I left off (returning Planner). As a planner, I want my open review at the top of the Streamline page, so I can continue in one click. | 10. User stories and acceptance criteria | Built |
| `US-46-02` | Know what I am starting (first-time Planner) | US-46-01 – Pick up where I left off | Built |
| `US-46-03` | See what is left (Planner) | US-46-02 – Know what I am starting | Built |
| `US-46-04` | Answer stage 1 faster (Planner) | US-46-03 – See what is left | Built |
| `US-46-05` | Clear words and calm screens (Planner) | US-46-04 – Answer stage 1 faster | Built |
| `US-46-06` | Finish well (Planner) | US-46-05 – Clear words and calm screens | Built |
| `US-46-07` | Use it on a phone (Planner on a phone) | US-46-06 – Finish well | Built |
| `US-46-08` | Know whether it got easier (Product owner) | US-46-07 – Use it on a phone | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

13 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-46-01` | Every change must make a review easier, faster, more pleasant or more useful (§1.1), and name which · **Requested by:** Product owner · **Why:** Keeps UX work from becoming decoration | 7.1 Step 1 – Question every requirement | Built |
| `BR-46-02` | No change may weaken a stage rule: the stage lock, named owners, counts not percentages, AI as suggestion only · **Requested by:** Product owner (D-27-3, BR-45-03, D-27-5, D-30-1) · **Why:** Speed must not come from skipping the method | 7.1 Step 1 – Question every requirement | Built |
| `BR-46-03` | The current screens are tested with five users **before** any change ships, and again after · **Requested by:** Design reviewer · **Why:** Measure first; §1.2 | 7.1 Step 1 – Question every requirement | Built |
| `BR-46-04` | A review with no change made yet can be **cancelled**. It leaves the lists and does not count as abandoned · **Requested by:** Product owner · **Why:** P-04: a wrong click should cost nothing | 7.2 Step 2 – Delete | Built |
| `BR-46-05` | Remove the second meaning of "Not needed": the stage action becomes **Skip this stage** · **Requested by:** Design reviewer · **Why:** P-12 | 7.2 Step 2 – Delete | Built |
| `BR-46-06` | Stop asking for a typed name when the source is **Myself** · **Requested by:** Planner · **Why:** P-08: the answer is already known | 7.2 Step 2 – Delete | Built |
| `BR-46-07` | Stage 1 rows lead with the verdict and show only the fields the chosen source needs · **Requested by:** Planner · **Why:** P-07 | 7.3 Step 3 – Simplify | Built |
| `BR-46-08` | Plain words for the hardest labels (§8, FR-46-15), checked in Khmer · **Requested by:** Khmer reviewer · **Why:** P-12 | 7.3 Step 3 – Simplify | Built |
| `BR-46-09` | One place for the review's errors: next to what caused them · **Requested by:** Design reviewer · **Why:** P-06, P-09 | 7.3 Step 3 – Simplify | Built |
| `BR-46-10` | The user can always see what is left in the current stage and jump to it · **Requested by:** Planner · **Why:** P-05, P-06 | 7.4 Step 4 – Accelerate | Built |
| `BR-46-11` | An open review is one click from the Streamline page and from the anchor's menu · **Requested by:** Planner · **Why:** P-01, P-03 | 7.4 Step 4 – Accelerate | Built |
| `BR-46-12` | Items come before the AI panel and the tips on every screen size · **Requested by:** Planner on a phone · **Why:** P-10, P-11 | 7.4 Step 4 – Accelerate | Built |
| `BR-46-13` | The V45 report counts the time to finish, refused stage completions and cancellations, so UX change is measured without asking anyone · **Requested by:** Product owner · **Why:** OBJ-01 to OBJ-03 | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the UX itself: question each pain, delete what is not needed, simplify what is left, make it faster, and only then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-46-01` | **Area:** Performance · **Requirement:** The start preview opens in under 1 s for a goal with 200 open tasks. Stage progress adds no extra request: it comes with the review | 9. Non-functional requirements | Built |
| `NFR-46-02` | **Area:** Responsiveness · **Requirement:** A stage 1 answer shows "Saved" within 1 s on a normal connection; the screen never waits for the save before the next field can be used | 9. Non-functional requirements | Built |
| `NFR-46-03` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Progress and save state are text and announced; focus moves to the first item left when Done is refused; collapsed panels are real buttons with expanded state | 9. Non-functional requirements | Built |
| `NFR-46-04` | **Area:** Consistency · **Requirement:** Stage progress and stage completion use one server rule; no copy of the rule in the frontend | 9. Non-functional requirements | Built |
| `NFR-46-05` | **Area:** Security and privacy · **Requirement:** The preview and cancel endpoints are user-scoped (404 for another user's anchor or review); a coach cannot cancel. The report keeps the minimum group of 5 (D-23-3) | 9. Non-functional requirements | Built |
| `NFR-46-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate, and `e2e/streamline.e2e.ts` (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

19 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-46-01` | **Given:** I have one open review at stage 2 with 3 items undecided · **When:** I open the Streamline page · **Then:** A Continue card is first and says "Stage 2 of 5: Delete · 3 left" | US-46-01 – Pick up where I left off | Built; UAT result not recorded |
| `AC-46-02` | **Given:** A goal with 6 open steps and 24 open tasks · **When:** I choose Streamline from its menu · **Then:** A preview shows 6 steps, 24 tasks, the estimated hours and a time estimate; no review exists until I press Start review | US-46-02 – Know what I am starting | Built; UAT result not recorded |
| `AC-46-03` | **Given:** That goal already has an open review · **When:** I choose Streamline again · **Then:** The preview offers Continue review and opens the open review | US-46-02 – Know what I am starting | Built; UAT result not recorded |
| `AC-46-04` | **Given:** I started a review and changed nothing · **When:** I choose Cancel this review and confirm · **Then:** It is gone from the list and the Continue card; the report counts it as cancelled, not abandoned | US-46-02 – Know what I am starting | Built; UAT result not recorded |
| `AC-46-05` | **Given:** I answered one item · **When:** I open the review page · **Then:** Cancel is not offered; Stop this review is | US-46-02 – Know what I am starting | Built; UAT result not recorded |
| `AC-46-06` | **Given:** Stage 1 with 30 items, 27 answered · **When:** I look at the stage · **Then:** It says "27 of 30 answered" | US-46-03 – See what is left | Built; UAT result not recorded |
| `AC-46-07` | **Given:** The same stage · **When:** I press Done, next stage · **Then:** The stage stays; only the 3 unanswered items show; the reason is next to the button; focus is on the first of them | US-46-03 – See what is left | Built; UAT result not recorded |
| `AC-46-08` | **Given:** A save fails for one item · **Then:** That row says why, keeps my text and offers Try again; the page status does not say "All changes saved" | US-46-03 – See what is left | Built; UAT result not recorded |
| `AC-46-09` | **Given:** An item · **When:** I choose Needed and Myself · **Then:** It counts as answered; my name is saved as the owner without typing | US-46-04 – Answer stage 1 faster | Built; UAT result not recorded |
| `AC-46-10` | **Given:** An item · **When:** I choose a partner as the source · **Then:** The person's name field and the role tick box appear (V45 unchanged) | US-46-04 – Answer stage 1 faster | Built; UAT result not recorded |
| `AC-46-11` | **Given:** Five items selected · **When:** I bulk-answer Myself, Needed · **Then:** All five are answered with my name as owner | US-46-04 – Answer stage 1 faster | Built; UAT result not recorded |
| `AC-46-12` | **Given:** Any stage · **When:** I read the page · **Then:** The stage action reads Skip this stage…; the verdict reads Not needed; no other label uses "Not needed" | US-46-05 – Clear words and calm screens | Built; UAT result not recorded |
| `AC-46-13` | **Given:** The AI panel has 6 suggestions · **When:** The stage opens · **Then:** One line shows "6 suggestions for this stage · Show" above the items; the items are visible without scrolling on a laptop | US-46-05 – Clear words and calm screens | Built; UAT result not recorded |
| `AC-46-14` | **Given:** Stage 4 with no measured tasks · **When:** I open it · **Then:** It explains why and offers Skip this stage with a reason I can edit | US-46-05 – Clear words and calm screens | Built; UAT result not recorded |
| `AC-46-15` | **Given:** Stage 5 done · **When:** The review completes · **Then:** The finish screen shows the summary, Open the goal, Streamline another (if a suggestion exists) and See all reviews | US-46-06 – Finish well | Built; UAT result not recorded |
| `AC-46-16` | **Given:** A 360 px screen · **When:** I open a review · **Then:** "Stage 1 of 5: Question" with previous and next; no sideways scroll; locked stages say Locked | US-46-07 – Use it on a phone | Built; UAT result not recorded |
| `AC-46-17` | **Given:** I hold View Streamline report · **When:** I open the report · **Then:** It shows median days to finish, refused completions per completed review and cancelled reviews; groups under 5 users stay hidden | US-46-08 – Know whether it got easier | Built; UAT result not recorded |
| `AC-46-18` | **Given:** Phase 1 and phase 3 tests are run · **Then:** `UX_TEST_STREAMLINE.md` holds both results side by side | US-46-08 – Know whether it got easier | Built; UAT result not recorded |
| `AC-46-19` | **Given:** A coach opens a participant's review · **Then:** They see progress counts and the new layout, and no Cancel, Skip, Done or save controls; the cancel endpoint answers 404 for them | US-46-08 – Know whether it got easier | Built; UAT result not recorded |

### Source text: acceptance and test notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 10. User stories and acceptance criteria | **Coach** (read-only, D-27-10) |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 12, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – Streamline user experience<br>**Item:** Version · **Value:** 46.0.0 – Draft<br>**Item:** Date · **Value:** 12 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-45-1 still open; see Q-46-1)<br>**Item:** Parent documents · **Value:** [Streamline consolidated BRD](VMS_BRD_Streamline_Consolidated.md) (BRD 27, 30, 32 as built), [BRD 45](VMS_BRD_V45.0.0.md) (results and report, built 12 Dec 2026), BRD 26 and 41 (interface styles), BRD 37 (sidebar)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 46.0.0 · **Change:** First draft. Changes from V45: V45 measured *whether* Streamline pays off and tightened the method. V46 is about the **experience of doing a review**: finding it, starting it, moving through a stage, knowing what is left, and finishing. It changes no stage rule · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has when they use Streamline. This BRD judges it on four qualities, and every requirement names the one it serves:<br>**Quality:** **Easy** · **Question it answers:** Can a first-time user finish a review without help? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How much time and how many actions does a review take? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does it feel calm and safe, never confusing or punishing? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Does the user get what they came for: a smaller, faster plan? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | The request gave the goal (better UX) but no usage data. V45's report was built today, so there is no 30-day baseline yet. This BRD therefore rests on:<br>- **A heuristic review of the screens as built** (12 Dec 2026): the Streamline page, the review page, the five stage panels, the AI panel, the summary and the start flow. Each finding in §3.1 points at what the screen does today.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-46-4).<br>- **Measure before changing:** phase 1 runs a five-person usability test on the current screens and adds the UX counts to the V45 report, before any screen changes ship.<br>Assumption A-01: the main user is the **Planner** persona from BRD 45 (one person, a few goals, many steps), using a laptop most of the time and a phone sometimes. |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Usability test on today's screens (FR-46-21); report counts (FR-46-20); Continue card, start preview, already-open path, Cancel, finish screen, way back (FR-46-01 to 04, 14, 16, 18) · **Why this order:** Baseline first; then the biggest dead ends, around the review<br>**Phase:** 2 · **Content:** Stage progress, Show what's left, refused-Done handling, compact stage 1, Myself fills itself, save state, AI panel and tips collapsed, Skip this stage, stage 4 with no data, plain words, reassurance (FR-46-05 to 13, 15, 19) · **Why this order:** Inside the stage, where most time is spent<br>**Phase:** 3 · **Content:** Phone layout (FR-46-17); second usability test; UAT, Khmer, user guide, API, CHANGELOG (FR-46-21, 22) · **Why this order:** Measure the change and close the release<br>Data: migration V118 adds `CANCELLED` to the review status check and `refused_completions` (integer, default 0) on `streamline_reviews`. |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

5 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Faster stage 1 leads to careless answers · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** No defaults for verdict or source (§7.6); V45 named-owner share (KPI-05 of V45) is watched | 12.4 Risks | Risk recorded in V46 |
| `R-02` | Cancel is used to hide reviews the user gave up on · **Likelihood:** Low · **Impact:** Low · **Mitigation:** Cancel only while nothing changed (FR-46-04) | 12.4 Risks | Risk recorded in V46 |
| `R-03` | Collapsing the AI panel lowers use of suggestions · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** The count stays visible; compare accepted cards before and after | 12.4 Risks | Risk recorded in V46 |
| `R-04` | Renamed labels confuse users of earlier versions · **Likelihood:** Low · **Impact:** Low · **Mitigation:** User guide note; data values unchanged | 12.4 Risks | Risk recorded in V46 |
| `R-05` | Five-user test too small to show differences · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** Treat test results as direction, the report as evidence | 12.4 Risks | Risk recorded in V46 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Stage rules, stage order and the AI rules do not change (BR-46-02).<br>- No Elon Musk name in the interface (D-27-11).<br>- Archive, never hard delete: Cancelled is a status, not a deletion (BR-12).<br>- Counts, never percentages, in user-facing results (D-27-5). |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the feature · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope; reads the report · **Named person:** To be named (Q-46-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, the usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording, above all the renamed labels · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Planner, first review** · **Goal:** Understand what to do and finish once · **What V46 gives them:** A preview before starting, a clear count of what is left, plain words<br>**Persona:** **Planner, returning** · **Goal:** Get through a review quickly · **What V46 gives them:** Continue card, shorter stage 1, collapsed tips and AI panel, Myself without typing<br>**Persona:** **Planner on a phone** · **Goal:** Answer a few items on the move · **What V46 gives them:** A compact stage header, items before the AI panel<br>**Persona:** **Coach** · **Goal:** Read a participant's review · **What V46 gives them:** The same clearer layout, read-only (D-27-10)<br>**Persona:** **Product owner** · **Goal:** Know whether the review is getting easier · **What V46 gives them:** Completion time, refused completions and cancellations in the report |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-46-1` | Who is the named product owner (still open from Q-45-1)? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-46-2` | How should "about N minutes" be worked out? · **Proposed answer:** 20 seconds per item in stage 1 plus 2 minutes per later stage, rounded to 5 minutes; tune after the test | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-46-3` | Should a cancelled review free the anchor at once for a new review? · **Proposed answer:** Yes | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-46-4` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-46-5` | Tips: closed after the first completed review, or a user setting? · **Proposed answer:** Closed after the first completed review; no setting | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-46-6` | Should Myself save the user's full name or the word "Myself"? · **Proposed answer:** The full name, so exports and coaches read clearly | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
