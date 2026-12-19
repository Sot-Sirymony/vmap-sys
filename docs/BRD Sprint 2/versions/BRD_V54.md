# BRD detail – V54: Plan checklist: see what your plan has, what it still needs, and fix it in one tap (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V54 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | The Plan checklist reads eight things about one dream (statement, strengths and gaps, inner blockers, goals, steps, owners and dates, resources needed, people), marks each done or not, offers **Do this next** on the first open item, and keeps a list of milestones. Underneath it is light and safe: it stores nothing and reads the plan itself. Using it is harder than it needs to be:<br>- **No picture of the whole.** Eight rows with circles; no "5 of 8", and nothing shows that four rows make the core plan (they decide "plan ready") while four are extras that never hold it back.<br>- **"Not done" does not say where.** "2 goals still without steps." "3 steps still without a date." Which ones? The user has to go and look.<br>- **Only one row can be acted on.** **Do this next** appears on the first open row; every other open row has no action. Done rows have no way to see what is there.<br>- **Two rows cannot be honestly done.** "Resources needed" is done only when an obstacle exists, and "People" only when a partner is linked. A plan that truly needs nothing more stays "not done" forever, and is never counted as a complete plan (FR-75).<br>- **Texts are built in English on the server.** "3 goals in place." is assembled from numbers and English nouns, so in Khmer these rows cannot be translated.<br>- **Clutter and loose ends:** six identical **Help with this section** buttons; the subtitle and a second help line say similar things; a separate draft notice; "Owners and dates" can only ever miss dates; milestones show raw dates (`2026-12-01`) and are removed by an X with no undo; the PDF is named `dream-plan-12.pdf`; switching dreams blanks the card without a loading sign; the dream picker shows titles only, with no sense of which dream needs work.<br>V54 fixes these in three phases: **a clear picture** (summary, core and extras, translated texts, dream switcher), **fix it from here** (what is missing, an action on every row, nothing needed), then **progress worth seeing** (milestones, plan ready moment, phone, accessibility, close-out). |

## 2. Project Background

### Register of problem statements from the source BRDs

17 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Card · **What happens today:** No count of done rows; no progress bar · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-02` | **Where:** Rows · **What happens today:** Core rows (statement, goals, steps, dates: `planReady`) and extras (strengths, inner blockers, resources, people) look the same; "Work through these in order" implies all are required · **Quality hurt:** E, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-03` | **Where:** Rows · **What happens today:** Extras sit between the statement and goals, so a user follows strengths and inner blockers before goals, while the core plan waits · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-04` | **Where:** Detail · **What happens today:** Counts only ("2 goals still without steps"); no names, no links · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-05` | **Where:** Actions · **What happens today:** **Do this next** only on the first open row; other open rows have no action; done rows have no "see them" · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-06` | **Where:** Resources, People · **What happens today:** Done only if an obstacle / partner exists; no way to say "nothing needed"; such plans never count as complete (FR-75) and invite made-up obstacles · **Quality hurt:** U, P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-07` | **Where:** Dates row · **What happens today:** Named "Owners and dates", but every step must have an owner to be saved, so only dates can ever be missing; the name sets the wrong expectation · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-08` | **Where:** Language · **What happens today:** Row details are English sentences built on the server (`count(...)` + noun), so Khmer users see English or a broken translation · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-09` | **Where:** Help · **What happens today:** **Help with this section** on six rows plus milestones: seven identical buttons · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-10` | **Where:** Top · **What happens today:** Subtitle, the help line "Build my plan builds it. The plan checklist checks it." and a draft notice: three lines of text before the dream picker · **Quality hurt:** F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-11` | **Where:** Dream picker · **What happens today:** A select with titles only; no state per dream; the page opens on the first dream, not the one that needs work · **Quality hurt:** E, F | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-12` | **Where:** Switching dream · **What happens today:** The card disappears until the new status loads; no loading sign · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-13` | **Where:** Milestones · **What happens today:** Raw ISO dates; X removes at once, no confirm or undo; nothing suggests a milestone when a goal is completed · **Quality hurt:** P, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-14` | **Where:** PDF · **What happens today:** File named `dream-plan-{id}.pdf` · **Quality hurt:** P | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-15` | **Where:** Errors · **What happens today:** One error line at the top for every action · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-16` | **Where:** Done state · **What happens today:** When the core plan is complete the subheader changes quietly; no next step (Today, Timeline) · **Quality hurt:** P, U | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |
| `P-17` | **Where:** Phone · **What happens today:** Rows with right-hand button stacks; milestone form wraps · **Quality hurt:** E | 3.1 Problems (heuristic review, 13 Dec 2026) | Addressed by V54 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Open · **Current state:** Subtitle, help line, draft notice, dream select (first dream) · **Future state (V54):** Title and subtitle; one line with the dream switcher and **Build my plan** / **Continue Build my plan · draft saved {date}**; opens on `?dreamId`, else the dream changed most recently that is not complete<br>**Moment:** Summary · **Current state:** Card subheader only · **Future state (V54):** **Core plan {n} of 4** with a progress bar; **Make it stronger {n} of 4**; when the core is complete: "Your core plan is ready" with **Go to Today** and **See the timeline**<br>**Moment:** Rows · **Current state:** Eight in one list · **Future state (V54):** Two groups: **Core plan** (Dream statement, Goals, Steps, Dates) and **Make it stronger** (Strengths and gaps, Inner blockers, Resources needed, People). Each row: state icon with text, name, one-line detail, one action<br>**Moment:** Missing items · **Current state:** Counts only · **Future state (V54):** An open row expands to list what is missing by name (up to 10, then "and {n} more"): goals without steps, steps without a date. Each name opens the record drawer; **Fix in Build my plan** opens the builder at that stage and goal<br>**Moment:** Actions · **Current state:** Do this next on one row · **Future state (V54):** Every open row has its action (**Fix**, **Add**, **Take the check**…); the first open core row is highlighted as **Do this next**. Done rows have **See them** (opens the vision map filtered to this dream at that level)<br>**Moment:** Resources, People · **Current state:** Done only if a record exists · **Future state (V54):** Also done when the user chooses **Nothing needed for now** (with an optional note); shown as "Nothing needed for now · {date}" with **Change**<br>**Moment:** Help · **Current state:** Seven Help buttons · **Future state (V54):** One **Ask the assistant** in the card header; the assistant opens with the row the user is on (focused or expanded) as its topic<br>**Moment:** Language · **Current state:** English sentences from the server · **Future state (V54):** Keys and numbers from the server; sentences, counts and plurals built in the user's language<br>**Moment:** Switch dream · **Current state:** Card blank · **Future state (V54):** Skeleton rows while loading; the switcher shows each dream as "{title} · core {n} of 4"<br>**Moment:** Milestones · **Current state:** ISO date, X removes · **Future state (V54):** Dates in the user's language; **⋯ → Remove** with Undo; when a goal of this dream is completed, a suggestion "Goal reached: {goal}. **Add as a milestone**"<br>**Moment:** PDF · **Current state:** `dream-plan-12.pdf` · **Future state (V54):** `{dream title}_plan_{date}.pdf`, letters of any language kept<br>**Moment:** Errors · **Current state:** Top of page · **Future state (V54):** Under the row or form that failed, with Try again |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Tick rows done by hand · **Why it was deleted:** Breaks BR-54-04; the checklist reads the plan · **Can come back if:** –<br>**Candidate:** AI score of plan quality · **Why it was deleted:** Build my plan's rule check (R-01 to R-08) already judges quality · **Can come back if:** Users want a quality view on saved plans<br>**Candidate:** All dreams' checklists on one page · **Why it was deleted:** The switcher states are enough; a long page of eight rows per dream · **Can come back if:** Users with many dreams ask for it<br>**Candidate:** New rows (budget, reviews, risks) · **Why it was deleted:** Each needs a rule and a decision; scope creep · **Can come back if:** A BRD adds them to the method<br>**Candidate:** Health checks (late steps, stale dates) · **Why it was deleted:** Today, Timeline Date problems (BRD 49) and Streamline cover them · **Can come back if:** Users expect them here (Q-54-5)<br>**Candidate:** Milestones linked to goals as records · **Why it was deleted:** A suggestion covers the need without a new link · **Can come back if:** Reports want milestones by goal<br>Kept, but **simplified**: missing items show up to 10 names; "Nothing needed for now" applies to two rows only. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

12 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | The user can say how complete a plan is and what to do next within seconds · **Measured by:** Test question (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | Every missing item is one or two taps from its fix · **Measured by:** Test task (KPI-02) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | More dreams reach a complete core plan · **Measured by:** Database counts (KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | "Done" means honest: no made-up records to tick a row · **Measured by:** Database counts (KPI-06) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-05` | The checklist feels clear and encouraging, in English and Khmer · **Measured by:** SUS (KPI-04), Khmer review (KPI-07) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Test users who say correctly how complete a plan is and what to do next within 15 seconds · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Test users who reach the exact missing item in two taps or fewer · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Test users who find the dream that needs most work · **Source:** Usability test · **Proposed target:** 5 of 5 within 30 seconds | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | System Usability Scale (SUS) for the Plan checklist · **Source:** Usability test · **Proposed target:** 80 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | Active dreams with a complete core plan · **Source:** Database counts · **Proposed target:** 20% more than the baseline after 8 weeks | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Obstacles or partners archived within 7 days of creation without any use (a sign of records made to tick a row) · **Source:** Database counts · **Proposed target:** Fewer than the baseline | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V54 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are proposals (Q-54-7). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - The Plan checklist page (`/plan`, `?dreamId=`): summary, rows and their grouping, details, actions, the dream switcher, help, the draft line, milestones, the PDF file name, errors, the plan-ready moment, phone and accessibility, English and Khmer wording.<br>- `GET /api/plan-status/{dreamId}` (or its current path): row keys, numbers and missing items instead of English sentences; a per-dream "nothing needed" choice for resources and people (subject to Q-54-3). |
| 4. Scope › 4.2 Out of scope | Removed under step 2 (see §7.6):<br>- New checklist rows (e.g. budget, risks, reviews).<br>- Scoring plan quality with AI.<br>- Editing goals and steps on the checklist page itself (the record drawer and Build my plan do this).<br>- A checklist across all dreams on one page (the dream switcher shows each dream's state instead).<br>- Sharing the checklist with a coach (coach views are unchanged, D-6).<br>Unchanged: what makes the core rows done and `planReady`; inner blockers shown as a count only, never text, never in the PDF or coach views (D-34-11, D-35-7); nothing sent to AI that is not today; D-23-3. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

7 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | Users use the checklist as described in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | Missing items can be read with the queries the status service already runs | 12.1 Assumptions | Assumption recorded |
| `A-03` | "Nothing needed for now" needs one small per-dream table (dream, row key, note, date), added by a migration | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | BRD 53 stage names for Fix in Build my plan (else BRD 35 names), BRD 41 record drawer | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Product owner answer to Q-54-3 before phase 2 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Five test participants and a design reviewer, phases 1 and 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-04` | Khmer reviewer, including counts and plurals | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

24 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-54-01` | **Header line**: the dream switcher, then **Build my plan** or **Continue Build my plan** with "Draft saved {date}" beneath it (D-35-3 unchanged), then **⋯** (Download PDF). The help line of D-35-2 moves into the subtitle: "See what one dream's plan has and what it still needs. Build my plan builds it; this checklist checks it." · **Serves:** F · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-02` | **Dream switcher**: each option shows the title and "Core {n} of 4" (or "Core plan ready"); archived dreams are not listed. Without `?dreamId`, the page opens on the most recently changed dream whose core plan is not complete, else the first dream · **Serves:** E, F · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-03` | **Summary**: "Core plan {n} of 4" with a progress bar and "Make it stronger {n} of 4". Announced to screen readers when it changes · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-04` | **Groups and order**: Core plan: Dream statement, Goals, Steps, Dates. Make it stronger: Strengths and gaps, Inner blockers, Resources needed, People. The group line under Make it stronger says "These make your plan stronger. They never hold back a ready plan." · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-05` | **Row**: state (icon and the word Done / To do / Nothing needed), name, one-line detail, one action. Done rows show **See them**; open rows show their action; the first open core row's action is the main button, labelled **Do this next** · **Serves:** E, F · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-06` | **Dates** (renamed from Owners and dates): done when every step has a date, as today. Owners are required whenever a step is saved, so the row no longer names them; its done detail reads "Every step has a date." · **Serves:** E · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-07` | **What is missing**: an open core row expands (button with `aria-expanded`) to list by name the goals without steps, or the steps without a date, up to 10, then "and {n} more". A name opens the record drawer (BRD 41); **Fix in Build my plan** opens the builder at the matching stage (BRD 53 names) and goal; the old-page link of D-35-4 stays as "or open the {page} page" · **Serves:** F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-08` | **Row actions**: Dream statement → **Write it** (builder, Your dream); Goals → **Add goals**; Steps → **Add steps**; Dates → **Fix dates**; Strengths and gaps → **Open strengths**; Inner blockers → **Take the 2-minute check** or **Open**; Resources needed → **Record what is missing** or **Nothing needed for now**; People → **Link a partner** or **Nothing needed for now** · **Serves:** F · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-09` | **Nothing needed for now** (subject to Q-54-3): on Resources needed and People, a small dialog with an optional note; stored per dream with the date; the row shows "Nothing needed for now · {date}" and **Change**. Adding an obstacle or partner later makes the row done by the record and clears the choice. Whether it counts for FR-75 complete plans follows Q-54-3 · **Serves:** U, P · **BR:** 4 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-54-10` | **Texts built in the user's language**: the API returns for each row `key`, `done`, `state` and numbers (e.g. `goalsWithoutSteps`, `undatedSteps`) and the missing items (id, code, title); the page builds sentences and plurals with `tr()`. The old `label` and `detail` fields stay one release for compatibility · **Serves:** P · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-11` | **One assistant button**: **Ask the assistant** in the card header opens the plan assistant (surface PLAN, unchanged) with the expanded or focused row as its topic, or the whole plan otherwise; Milestones keep the assistant through the same button · **Serves:** E · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-12` | **Loading and errors**: switching dream shows skeleton rows; a failed load shows the error in the card with Try again; a failed milestone or PDF action shows its error under that form or menu · **Serves:** P, E · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-13` | **Core plan ready**: when the core becomes complete (or on opening a complete plan), a short line "Your core plan is ready." with **Go to Today** and **See the timeline**; shown once per dream with a celebratory but quiet style, then as a calm line · **Serves:** P, U · **BR:** 14 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-14` | **Milestones**: dates with `formatDate` in the user's language, newest first; **⋯ → Remove** with Undo; the add form keeps title and date · **Serves:** P · **BR:** 13 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-15` | **Milestone suggestion**: when a goal of this dream is Completed and no milestone has its title, the card shows "Goal reached: {goal} · {date}. **Add as a milestone**" (prefills the form) and **Not now** (hides that suggestion) · **Serves:** U · **BR:** 13 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-54-16` | **PDF file name**: `{dream title}_plan_{yyyy-mm-dd}.pdf`, with letters and digits of any script kept and unsafe characters removed (the BRD 51 FR-51-16 rule) · **Serves:** P · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-17` | **Phone (below 600 px)**: one column; each row's action sits under its text at full width; missing-item lists and the milestone form stack; the summary stays above the rows · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-18` | **Usability test**: `docs/UX_TEST_PLAN_CHECKLIST.md`, five tasks (say how complete a given dream's plan is and what to do next; find the goal without steps and add one; mark that the plan needs no extra people, then change it; find the dream that needs most work; add a milestone from a reached goal), five users before (phase 1) and after (phase 3) · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-54-19` | Docs: `UAT_V54.md`, user guide (Plan checklist), API (plan status fields), CHANGELOG, `km-review-v54.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-54-01` | See where my plan stands (Just built a plan) | 10. User stories and acceptance criteria | Built |
| `US-54-02` | Choose the right dream (Several dreams) | US-54-01 – See where my plan stands | Built |
| `US-54-03` | Be honest about extras (Honest planner) | US-54-02 – Choose the right dream | Built |
| `US-54-04` | In my language (Khmer-first user) | US-54-03 – Be honest about extras | Built |
| `US-54-05` | Progress worth seeing (All) | US-54-04 – In my language | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

14 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-54-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about the user | 7.1 Step 1 – Question every requirement | Built |
| `BR-54-02` | No change alters what makes the core rows done, `planReady`, inner blocker privacy or D-23-3 · **Requested by:** Product owner · **Why:** Trust in the checklist | 7.1 Step 1 – Question every requirement | Built |
| `BR-54-03` | Today's page is tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-54-04` | A row can be done only by what is true about the plan, never by ticking it · **Requested by:** Product owner · **Why:** "Done" stays honest (OBJ-04) | 7.1 Step 1 – Question every requirement | Built |
| `BR-54-05` | Remove the six row-level Help buttons in favour of one · **Requested by:** Design reviewer · **Why:** P-09 | 7.2 Step 2 – Delete | Built |
| `BR-54-06` | Remove the separate help line and draft notice; their content joins the header line · **Requested by:** Design reviewer · **Why:** P-10 | 7.2 Step 2 – Delete | Built |
| `BR-54-07` | Remove English sentences from the API response · **Requested by:** Khmer reviewer · **Why:** P-08 | 7.2 Step 2 – Delete | Built |
| `BR-54-08` | Rows grouped into Core plan and Make it stronger, each with a count · **Requested by:** Planner · **Why:** P-01, P-02, P-03 | 7.3 Step 3 – Simplify | Built |
| `BR-54-09` | Each row has one clear action · **Requested by:** Planner · **Why:** P-05 | 7.3 Step 3 – Simplify | Built |
| `BR-54-10` | Row names say what they check · **Requested by:** Design reviewer · **Why:** P-07 | 7.3 Step 3 – Simplify | Built |
| `BR-54-11` | Missing items are named and linked · **Requested by:** Planner · **Why:** P-04 | 7.4 Step 4 – Accelerate | Built |
| `BR-54-12` | The page opens on the dream that needs work · **Requested by:** Planner · **Why:** P-11 | 7.4 Step 4 – Accelerate | Built |
| `BR-54-13` | A completed goal suggests a milestone · **Requested by:** Planner · **Why:** P-13 | 7.5 Step 5 – Automate | Built |
| `BR-54-14` | Completing the core plan points to what comes next · **Requested by:** Planner · **Why:** P-16 | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the Plan checklist UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-54-01` | **Area:** Performance · **Requirement:** Plan status for a dream with 10 goals and 100 steps in under 500 ms; the switcher's states for 10 dreams in under 1 s (one request, not one per dream) | 9. Non-functional requirements | Built |
| `NFR-54-02` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. State is not shown by icon alone; groups are headed lists; expanding rows use disclosure buttons; the summary change and Undo are announced | 9. Non-functional requirements | Built |
| `NFR-54-03` | **Area:** Privacy · **Requirement:** Inner blockers still count only, never text, never in the PDF or coach views (D-34-11, D-35-7); missing items list only the user's own goals and steps; admins never see plan data (D-23-3) | 9. Non-functional requirements | Built |
| `NFR-54-04` | **Area:** Security · **Requirement:** New fields and the "nothing needed" choice are user-scoped (404 otherwise) and in the access sweep | 9. Non-functional requirements | Built |
| `NFR-54-05` | **Area:** Compatibility · **Requirement:** Existing links (`/plan?dreamId=`, Build my plan's **See your plan checklist**) keep working; the old `label` / `detail` fields stay one release | 9. Non-functional requirements | Built |
| `NFR-54-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

16 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-54-01` | **Given:** A dream with statement, goals, and one goal without steps · **When:** I open the checklist · **Then:** "Core plan 2 of 4"; Steps is To do with **Do this next**; Make it stronger shows its own count | US-54-01 – See where my plan stands | Built; UAT result not recorded |
| `AC-54-02` | **Given:** That Steps row · **When:** I expand it · **Then:** The goal without steps is named; its name opens the drawer; Fix in Build my plan opens Steps on that goal | US-54-01 – See where my plan stands | Built; UAT result not recorded |
| `AC-54-03` | **Given:** Three steps without dates · **When:** I expand Dates · **Then:** All three steps are named, each opening its drawer | US-54-01 – See where my plan stands | Built; UAT result not recorded |
| `AC-54-04` | **Given:** A done Goals row · **When:** I choose See them · **Then:** The vision map opens on this dream at goal level | US-54-01 – See where my plan stands | Built; UAT result not recorded |
| `AC-54-05` | **Given:** Three dreams, one with a ready core plan · **When:** I open the switcher · **Then:** Each shows "Core {n} of 4" or "Core plan ready" | US-54-02 – Choose the right dream | Built; UAT result not recorded |
| `AC-54-06` | **Given:** No `?dreamId` · **When:** I open the checklist · **Then:** It opens on the most recently changed dream whose core plan is not complete | US-54-02 – Choose the right dream | Built; UAT result not recorded |
| `AC-54-07` | **Given:** I switch dream · **Then:** Skeleton rows, then the new dream's rows; no blank card | US-54-02 – Choose the right dream | Built; UAT result not recorded |
| `AC-54-08` | **Given:** No partner linked · **When:** I choose Nothing needed for now on People · **Then:** The row shows "Nothing needed for now · {date}" and Change | US-54-03 – Be honest about extras | Built; UAT result not recorded |
| `AC-54-09` | **Given:** That choice · **When:** I later link a partner to the dream · **Then:** The row is done by the partner; the choice is cleared | US-54-03 – Be honest about extras | Built; UAT result not recorded |
| `AC-54-10` | **Given:** Khmer is the language; 3 steps without a date · **When:** I read the Dates row · **Then:** The whole detail is in Khmer with the number | US-54-04 – In my language | Built; UAT result not recorded |
| `AC-54-11` | **Given:** Khmer · **When:** I read milestones · **Then:** Dates in Khmer | US-54-04 – In my language | Built; UAT result not recorded |
| `AC-54-12` | **Given:** The last core row becomes done · **When:** I return to the checklist · **Then:** "Your core plan is ready." with Go to Today and See the timeline | US-54-05 – Progress worth seeing | Built; UAT result not recorded |
| `AC-54-13` | **Given:** A goal of this dream completed · **When:** I open Milestones · **Then:** "Goal reached: {goal}. Add as a milestone"; choosing it prefills the form | US-54-05 – Progress worth seeing | Built; UAT result not recorded |
| `AC-54-14` | **Given:** A milestone · **When:** I choose ⋯ → Remove · **Then:** It is removed with Undo | US-54-05 – Progress worth seeing | Built; UAT result not recorded |
| `AC-54-15` | **Given:** A dream "ផែនការ ២០២៧" · **When:** I download the PDF · **Then:** The file name keeps the Khmer title and the date | US-54-05 – Progress worth seeing | Built; UAT result not recorded |
| `AC-54-16` | **Given:** A 360 px screen · **When:** I use the checklist · **Then:** No sideways scroll; actions full width under each row | US-54-05 – Progress worth seeing | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 13, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – **Plan checklist** user experience<br>**Item:** Version · **Value:** 54.0.0 – Draft<br>**Item:** Date · **Value:** 13 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-54-1)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 54.0.0 · **Change:** First draft. BRD 35 made the Plan checklist the place that *checks* a dream's plan, while Build my plan *builds* it. V54 improves the whole experience of using the checklist: a clear picture of what is done and what is not, which items matter most, exactly what is missing and a direct way to fix it, the right state for every dream, milestones that feel like progress, and a phone layout. It changes no plan data, no Build my plan rule and no privacy rule. One rule question (an honest "nothing needed" for resources and people, FR-75) is put to the product owner as Q-54-3 · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has with the Plan checklist: how easy it is to read, how efficient it is to act on, how pleasant it feels, and whether it really helps them finish a plan they can follow. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Can the user tell at a glance how complete the plan is and what matters most? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How many taps from "not done" to the exact thing to fix? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does the page feel encouraging and honest, in the user's own language? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Does a "done" checklist mean a plan the user can actually follow? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data exists. This BRD rests on:<br>- **A heuristic review as built** (13 Dec 2026): `PlanPage.tsx` (the page, `stagePath`, `builderPath`, milestones) and `PlanStatusService.java` (the eight rows, what makes each one done, `planReady`, `countCompletePlans`). Each problem in §3.1 points at what the page does today.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-54-7).<br>Assumption A-01: the main user has 2 to 6 dreams, plans one at a time, and comes to the checklist after Build my plan, from the dream page, or from the sidebar to see "where am I with this dream?". |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Usability test on today's page (FR-54-18); header line, dream switcher, summary, groups, rows, Dates row (FR-54-01 to 06); texts in the user's language (FR-54-10); one assistant button, loading and errors (FR-54-11, 12) · **Why this order:** Baseline, then a clear picture<br>**Phase:** 2 · **Content:** What is missing, row actions (FR-54-07, 08); Nothing needed for now with its migration (FR-54-09, after Q-54-3); PDF file name (FR-54-16) · **Why this order:** Fix it from here<br>**Phase:** 3 · **Content:** Core plan ready, milestones, milestone suggestion (FR-54-13 to 15); phone (FR-54-17); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-54-18, 19) · **Why this order:** Progress worth seeing, then measure and release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

4 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | "Nothing needed for now" becomes an easy way to skip thinking about help · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** Shown beside the main action, not instead of it; dated and visible; "for now" wording; Q-54-3 | 12.4 Risks | Risk recorded in V54 |
| `R-02` | Opening on "the dream that needs work" surprises users who expect the first dream · **Likelihood:** Low · **Impact:** Low · **Mitigation:** The switcher shows the choice; `?dreamId` always wins | 12.4 Risks | Risk recorded in V54 |
| `R-03` | Changing the API's text fields breaks other callers · **Likelihood:** Low · **Impact:** Medium · **Mitigation:** Old fields kept one release (NFR-54-05) | 12.4 Risks | Risk recorded in V54 |
| `R-04` | The celebration feels childish · **Likelihood:** Low · **Impact:** Low · **Mitigation:** Quiet style, shown once per dream | 12.4 Risks | Risk recorded in V54 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Core rows, `planReady` and inner blocker privacy unchanged (BR-54-02).<br>- Rows are never ticked by hand (BR-54-04).<br>- No book text in the interface. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope and the FR-75 question · **Named person:** To be named (Q-54-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording, counts and plurals · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Just built a plan** · **Goal:** Check nothing important is missing · **What V54 gives them:** "Core plan 3 of 4", the exact goals without steps, Fix links<br>**Persona:** **Several dreams** · **Goal:** See which dream needs work · **What V54 gives them:** Dream switcher with each dream's state; opens on the one that needs work<br>**Persona:** **Honest planner** · **Goal:** Mark that a plan needs no extra resources or people · **What V54 gives them:** **Nothing needed for now**, with a reason, reversible<br>**Persona:** **Khmer-first user** · **Goal:** Read the checklist in Khmer · **What V54 gives them:** Texts built on the client from keys and numbers<br>**Persona:** **Coach** · **Goal:** Unchanged · **What V54 gives them:** Still sees only what participants share (D-6) |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

7 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-54-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-54-2` | Should Strengths and gaps and Inner blockers move after the core rows (a change from BRD 8.1 order)? · **Proposed answer:** Yes, under Make it stronger | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-54-3` | Does "Nothing needed for now" on Resources needed count towards complete plans (FR-75)? · **Proposed answer:** Yes; today's rule pushes users to invent obstacles | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-54-4` | Should the checklist show inner blockers' count at all when the user has chosen not to name any? · **Proposed answer:** Yes, as today (count only) | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-54-5` | Should a "Keep it healthy" group (late steps, past dates) be added later? · **Proposed answer:** Not in V54 (§7.6) | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-54-6` | Should the page open on the dream that needs work, or always on the last dream viewed? · **Proposed answer:** The dream that needs work | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-54-7` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
