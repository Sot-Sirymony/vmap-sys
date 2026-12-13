# BRD – Plan checklist: see what your plan has, what it still needs, and fix it in one tap (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Plan checklist** user experience |
| Version | 54.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-54-1) |
| Parent documents | BRD 8 / 8.1 (FR-73 plan status, FR-74 milestones, FR-75 complete plans count, BR-63 strengths), BRD 11 (plan assistant on the page), BRD 34 (inner blockers, D-34-11, D-34-12), BRD 35 (Plan checklist name and links, D-35-1 to D-35-8), [BRD 53](VMS_BRD_V53.0.0.md) (Build my plan: six stages, `?stage=` mapping), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 54.0.0 | First draft. BRD 35 made the Plan checklist the place that *checks* a dream's plan, while Build my plan *builds* it. V54 improves the whole experience of using the checklist: a clear picture of what is done and what is not, which items matter most, exactly what is missing and a direct way to fix it, the right state for every dream, milestones that feel like progress, and a phone layout. It changes no plan data, no Build my plan rule and no privacy rule. One rule question (an honest "nothing needed" for resources and people, FR-75) is put to the product owner as Q-54-3 | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has with the Plan checklist: how easy it is to read, how
efficient it is to act on, how pleasant it feels, and whether it really helps them finish a plan they can follow. Each
requirement names the quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Can the user tell at a glance how complete the plan is and what matters most? | E |
| **Efficient** | How many taps from "not done" to the exact thing to fix? | F |
| **Pleasant** | Does the page feel encouraging and honest, in the user's own language? | P |
| **Useful** | Does a "done" checklist mean a plan the user can actually follow? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `PlanPage.tsx` (the page, `stagePath`, `builderPath`, milestones)
  and `PlanStatusService.java` (the eight rows, what makes each one done, `planReady`, `countCompletePlans`). Each
  problem in §3.1 points at what the page does today.
- **BRD 53 is assumed built first.** Links into Build my plan use its six stages; until then the BRD 35 stage names
  apply.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-54-7).

Assumption A-01: the main user has 2 to 6 dreams, plans one at a time, and comes to the checklist after Build my plan,
from the dream page, or from the sidebar to see "where am I with this dream?".

---

## 2. Executive summary

The Plan checklist reads eight things about one dream (statement, strengths and gaps, inner blockers, goals, steps,
owners and dates, resources needed, people), marks each done or not, offers **Do this next** on the first open item,
and keeps a list of milestones. Underneath it is light and safe: it stores nothing and reads the plan itself. Using it
is harder than it needs to be:

- **No picture of the whole.** Eight rows with circles; no "5 of 8", and nothing shows that four rows make the core
  plan (they decide "plan ready") while four are extras that never hold it back.
- **"Not done" does not say where.** "2 goals still without steps." "3 steps still without a date." Which ones? The
  user has to go and look.
- **Only one row can be acted on.** **Do this next** appears on the first open row; every other open row has no action.
  Done rows have no way to see what is there.
- **Two rows cannot be honestly done.** "Resources needed" is done only when an obstacle exists, and "People" only when
  a partner is linked. A plan that truly needs nothing more stays "not done" forever, and is never counted as a
  complete plan (FR-75).
- **Texts are built in English on the server.** "3 goals in place." is assembled from numbers and English nouns, so in
  Khmer these rows cannot be translated.
- **Clutter and loose ends:** six identical **Help with this section** buttons; the subtitle and a second help line say
  similar things; a separate draft notice; "Owners and dates" can only ever miss dates; milestones show raw dates
  (`2026-12-01`) and are removed by an X with no undo; the PDF is named `dream-plan-12.pdf`; switching dreams blanks the
  card without a loading sign; the dream picker shows titles only, with no sense of which dream needs work.

V54 fixes these in three phases: **a clear picture** (summary, core and extras, translated texts, dream switcher),
**fix it from here** (what is missing, an action on every row, nothing needed), then **progress worth seeing**
(milestones, plan ready moment, phone, accessibility, close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Card | No count of done rows; no progress bar | E |
| P-02 | Rows | Core rows (statement, goals, steps, dates: `planReady`) and extras (strengths, inner blockers, resources, people) look the same; "Work through these in order" implies all are required | E, U |
| P-03 | Rows | Extras sit between the statement and goals, so a user follows strengths and inner blockers before goals, while the core plan waits | E |
| P-04 | Detail | Counts only ("2 goals still without steps"); no names, no links | F |
| P-05 | Actions | **Do this next** only on the first open row; other open rows have no action; done rows have no "see them" | F |
| P-06 | Resources, People | Done only if an obstacle / partner exists; no way to say "nothing needed"; such plans never count as complete (FR-75) and invite made-up obstacles | U, P |
| P-07 | Dates row | Named "Owners and dates", but every step must have an owner to be saved, so only dates can ever be missing; the name sets the wrong expectation | E |
| P-08 | Language | Row details are English sentences built on the server (`count(...)` + noun), so Khmer users see English or a broken translation | P |
| P-09 | Help | **Help with this section** on six rows plus milestones: seven identical buttons | E |
| P-10 | Top | Subtitle, the help line "Build my plan builds it. The plan checklist checks it." and a draft notice: three lines of text before the dream picker | F |
| P-11 | Dream picker | A select with titles only; no state per dream; the page opens on the first dream, not the one that needs work | E, F |
| P-12 | Switching dream | The card disappears until the new status loads; no loading sign | P |
| P-13 | Milestones | Raw ISO dates; X removes at once, no confirm or undo; nothing suggests a milestone when a goal is completed | P, U |
| P-14 | PDF | File named `dream-plan-{id}.pdf` | P |
| P-15 | Errors | One error line at the top for every action | E |
| P-16 | Done state | When the core plan is complete the subheader changes quietly; no next step (Today, Timeline) | P, U |
| P-17 | Phone | Rows with right-hand button stacks; milestone form wraps | E |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | The user can say how complete a plan is and what to do next within seconds | Test question (KPI-01) |
| OBJ-02 | Every missing item is one or two taps from its fix | Test task (KPI-02) |
| OBJ-03 | More dreams reach a complete core plan | Database counts (KPI-05) |
| OBJ-04 | "Done" means honest: no made-up records to tick a row | Database counts (KPI-06) |
| OBJ-05 | The checklist feels clear and encouraging, in English and Khmer | SUS (KPI-04), Khmer review (KPI-07) |

---

## 4. Scope

### 4.1 In scope

- The Plan checklist page (`/plan`, `?dreamId=`): summary, rows and their grouping, details, actions, the dream
  switcher, help, the draft line, milestones, the PDF file name, errors, the plan-ready moment, phone and accessibility,
  English and Khmer wording.
- `GET /api/plan-status/{dreamId}` (or its current path): row keys, numbers and missing items instead of English
  sentences; a per-dream "nothing needed" choice for resources and people (subject to Q-54-3).

### 4.2 Out of scope

Removed under step 2 (see §7.6):

- New checklist rows (e.g. budget, risks, reviews).
- Scoring plan quality with AI.
- Editing goals and steps on the checklist page itself (the record drawer and Build my plan do this).
- A checklist across all dreams on one page (the dream switcher shows each dream's state instead).
- Sharing the checklist with a coach (coach views are unchanged, D-6).

Unchanged: what makes the core rows done and `planReady`; inner blockers shown as a count only, never text, never in
the PDF or coach views (D-34-11, D-35-7); nothing sent to AI that is not today; D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope and the FR-75 question | To be named (Q-54-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording, counts and plurals | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V54 gives them |
| --- | --- | --- |
| **Just built a plan** | Check nothing important is missing | "Core plan 3 of 4", the exact goals without steps, Fix links |
| **Several dreams** | See which dream needs work | Dream switcher with each dream's state; opens on the one that needs work |
| **Honest planner** | Mark that a plan needs no extra resources or people | **Nothing needed for now**, with a reason, reversible |
| **Khmer-first user** | Read the checklist in Khmer | Texts built on the client from keys and numbers |
| **Coach** | Unchanged | Still sees only what participants share (D-6) |

---

## 6. Current-state vs future-state journey

| Moment | Current state | Future state (V54) |
| --- | --- | --- |
| Open | Subtitle, help line, draft notice, dream select (first dream) | Title and subtitle; one line with the dream switcher and **Build my plan** / **Continue Build my plan · draft saved {date}**; opens on `?dreamId`, else the dream changed most recently that is not complete |
| Summary | Card subheader only | **Core plan {n} of 4** with a progress bar; **Make it stronger {n} of 4**; when the core is complete: "Your core plan is ready" with **Go to Today** and **See the timeline** |
| Rows | Eight in one list | Two groups: **Core plan** (Dream statement, Goals, Steps, Dates) and **Make it stronger** (Strengths and gaps, Inner blockers, Resources needed, People). Each row: state icon with text, name, one-line detail, one action |
| Missing items | Counts only | An open row expands to list what is missing by name (up to 10, then "and {n} more"): goals without steps, steps without a date. Each name opens the record drawer; **Fix in Build my plan** opens the builder at that stage and goal |
| Actions | Do this next on one row | Every open row has its action (**Fix**, **Add**, **Take the check**…); the first open core row is highlighted as **Do this next**. Done rows have **See them** (opens the vision map filtered to this dream at that level) |
| Resources, People | Done only if a record exists | Also done when the user chooses **Nothing needed for now** (with an optional note); shown as "Nothing needed for now · {date}" with **Change** |
| Help | Seven Help buttons | One **Ask the assistant** in the card header; the assistant opens with the row the user is on (focused or expanded) as its topic |
| Language | English sentences from the server | Keys and numbers from the server; sentences, counts and plurals built in the user's language |
| Switch dream | Card blank | Skeleton rows while loading; the switcher shows each dream as "{title} · core {n} of 4" |
| Milestones | ISO date, X removes | Dates in the user's language; **⋯ → Remove** with Undo; when a goal of this dream is completed, a suggestion "Goal reached: {goal}. **Add as a milestone**" |
| PDF | `dream-plan-12.pdf` | `{dream title}_plan_{date}.pdf`, letters of any language kept |
| Errors | Top of page | Under the row or form that failed, with Try again |

---

## 7. Business requirements

The five-step method is applied to the Plan checklist UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-54-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-54-02 | No change alters what makes the core rows done, `planReady`, inner blocker privacy or D-23-3 | Product owner | Trust in the checklist |
| BR-54-03 | Today's page is tested with five users before changes ship, and again after | Design reviewer | Measure first |
| BR-54-04 | A row can be done only by what is true about the plan, never by ticking it | Product owner | "Done" stays honest (OBJ-04) |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-54-05 | Remove the six row-level Help buttons in favour of one | Design reviewer | P-09 |
| BR-54-06 | Remove the separate help line and draft notice; their content joins the header line | Design reviewer | P-10 |
| BR-54-07 | Remove English sentences from the API response | Khmer reviewer | P-08 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-54-08 | Rows grouped into Core plan and Make it stronger, each with a count | Planner | P-01, P-02, P-03 |
| BR-54-09 | Each row has one clear action | Planner | P-05 |
| BR-54-10 | Row names say what they check | Design reviewer | P-07 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-54-11 | Missing items are named and linked | Planner | P-04 |
| BR-54-12 | The page opens on the dream that needs work | Planner | P-11 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-54-13 | A completed goal suggests a milestone | Planner | P-13 |
| BR-54-14 | Completing the core plan points to what comes next | Planner | P-16 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Tick rows done by hand | Breaks BR-54-04; the checklist reads the plan | – |
| AI score of plan quality | Build my plan's rule check (R-01 to R-08) already judges quality | Users want a quality view on saved plans |
| All dreams' checklists on one page | The switcher states are enough; a long page of eight rows per dream | Users with many dreams ask for it |
| New rows (budget, reviews, risks) | Each needs a rule and a decision; scope creep | A BRD adds them to the method |
| Health checks (late steps, stale dates) | Today, Timeline Date problems (BRD 49) and Streamline cover them | Users expect them here (Q-54-5) |
| Milestones linked to goals as records | A suggestion covers the need without a new link | Reports want milestones by goal |

Kept, but **simplified**: missing items show up to 10 names; "Nothing needed for now" applies to two rows only.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-54-01 | **Header line**: the dream switcher, then **Build my plan** or **Continue Build my plan** with "Draft saved {date}" beneath it (D-35-3 unchanged), then **⋯** (Download PDF). The help line of D-35-2 moves into the subtitle: "See what one dream's plan has and what it still needs. Build my plan builds it; this checklist checks it." | F | 6 | Must |
| FR-54-02 | **Dream switcher**: each option shows the title and "Core {n} of 4" (or "Core plan ready"); archived dreams are not listed. Without `?dreamId`, the page opens on the most recently changed dream whose core plan is not complete, else the first dream | E, F | 12 | Must |
| FR-54-03 | **Summary**: "Core plan {n} of 4" with a progress bar and "Make it stronger {n} of 4". Announced to screen readers when it changes | E | 8 | Must |
| FR-54-04 | **Groups and order**: Core plan: Dream statement, Goals, Steps, Dates. Make it stronger: Strengths and gaps, Inner blockers, Resources needed, People. The group line under Make it stronger says "These make your plan stronger. They never hold back a ready plan." | E | 8 | Must |
| FR-54-05 | **Row**: state (icon and the word Done / To do / Nothing needed), name, one-line detail, one action. Done rows show **See them**; open rows show their action; the first open core row's action is the main button, labelled **Do this next** | E, F | 9 | Must |
| FR-54-06 | **Dates** (renamed from Owners and dates): done when every step has a date, as today. Owners are required whenever a step is saved, so the row no longer names them; its done detail reads "Every step has a date." | E | 10 | Must |
| FR-54-07 | **What is missing**: an open core row expands (button with `aria-expanded`) to list by name the goals without steps, or the steps without a date, up to 10, then "and {n} more". A name opens the record drawer (BRD 41); **Fix in Build my plan** opens the builder at the matching stage (BRD 53 names) and goal; the old-page link of D-35-4 stays as "or open the {page} page" | F | 11 | Must |
| FR-54-08 | **Row actions**: Dream statement → **Write it** (builder, Your dream); Goals → **Add goals**; Steps → **Add steps**; Dates → **Fix dates**; Strengths and gaps → **Open strengths**; Inner blockers → **Take the 2-minute check** or **Open**; Resources needed → **Record what is missing** or **Nothing needed for now**; People → **Link a partner** or **Nothing needed for now** | F | 9 | Must |
| FR-54-09 | **Nothing needed for now** (subject to Q-54-3): on Resources needed and People, a small dialog with an optional note; stored per dream with the date; the row shows "Nothing needed for now · {date}" and **Change**. Adding an obstacle or partner later makes the row done by the record and clears the choice. Whether it counts for FR-75 complete plans follows Q-54-3 | U, P | 4 | Should |
| FR-54-10 | **Texts built in the user's language**: the API returns for each row `key`, `done`, `state` and numbers (e.g. `goalsWithoutSteps`, `undatedSteps`) and the missing items (id, code, title); the page builds sentences and plurals with `tr()`. The old `label` and `detail` fields stay one release for compatibility | P | 7 | Must |
| FR-54-11 | **One assistant button**: **Ask the assistant** in the card header opens the plan assistant (surface PLAN, unchanged) with the expanded or focused row as its topic, or the whole plan otherwise; Milestones keep the assistant through the same button | E | 5 | Must |
| FR-54-12 | **Loading and errors**: switching dream shows skeleton rows; a failed load shows the error in the card with Try again; a failed milestone or PDF action shows its error under that form or menu | P, E | 10 | Must |
| FR-54-13 | **Core plan ready**: when the core becomes complete (or on opening a complete plan), a short line "Your core plan is ready." with **Go to Today** and **See the timeline**; shown once per dream with a celebratory but quiet style, then as a calm line | P, U | 14 | Must |
| FR-54-14 | **Milestones**: dates with `formatDate` in the user's language, newest first; **⋯ → Remove** with Undo; the add form keeps title and date | P | 13 | Must |
| FR-54-15 | **Milestone suggestion**: when a goal of this dream is Completed and no milestone has its title, the card shows "Goal reached: {goal} · {date}. **Add as a milestone**" (prefills the form) and **Not now** (hides that suggestion) | U | 13 | Should |
| FR-54-16 | **PDF file name**: `{dream title}_plan_{yyyy-mm-dd}.pdf`, with letters and digits of any script kept and unsafe characters removed (the BRD 51 FR-51-16 rule) | P | – | Must |
| FR-54-17 | **Phone (below 600 px)**: one column; each row's action sits under its text at full width; missing-item lists and the milestone form stack; the summary stays above the rows | E | 8 | Must |
| FR-54-18 | **Usability test**: `docs/UX_TEST_PLAN_CHECKLIST.md`, five tasks (say how complete a given dream's plan is and what to do next; find the goal without steps and add one; mark that the plan needs no extra people, then change it; find the dream that needs most work; add a milestone from a reached goal), five users before (phase 1) and after (phase 3) | U | 3 | Must |
| FR-54-19 | Docs: `UAT_V54.md`, user guide (Plan checklist), API (plan status fields), CHANGELOG, `km-review-v54.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-54-01 | Performance | Plan status for a dream with 10 goals and 100 steps in under 500 ms; the switcher's states for 10 dreams in under 1 s (one request, not one per dream) |
| NFR-54-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. State is not shown by icon alone; groups are headed lists; expanding rows use disclosure buttons; the summary change and Undo are announced |
| NFR-54-03 | Privacy | Inner blockers still count only, never text, never in the PDF or coach views (D-34-11, D-35-7); missing items list only the user's own goals and steps; admins never see plan data (D-23-3) |
| NFR-54-04 | Security | New fields and the "nothing needed" choice are user-scoped (404 otherwise) and in the access sweep |
| NFR-54-05 | Compatibility | Existing links (`/plan?dreamId=`, Build my plan's **See your plan checklist**) keep working; the old `label` / `detail` fields stay one release |
| NFR-54-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-54-01 – See where my plan stands** (Just built a plan)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-54-01 | A dream with statement, goals, and one goal without steps | I open the checklist | "Core plan 2 of 4"; Steps is To do with **Do this next**; Make it stronger shows its own count |
| AC-54-02 | That Steps row | I expand it | The goal without steps is named; its name opens the drawer; Fix in Build my plan opens Steps on that goal |
| AC-54-03 | Three steps without dates | I expand Dates | All three steps are named, each opening its drawer |
| AC-54-04 | A done Goals row | I choose See them | The vision map opens on this dream at goal level |

**US-54-02 – Choose the right dream** (Several dreams)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-54-05 | Three dreams, one with a ready core plan | I open the switcher | Each shows "Core {n} of 4" or "Core plan ready" |
| AC-54-06 | No `?dreamId` | I open the checklist | It opens on the most recently changed dream whose core plan is not complete |
| AC-54-07 | I switch dream | – | Skeleton rows, then the new dream's rows; no blank card |

**US-54-03 – Be honest about extras** (Honest planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-54-08 | No partner linked | I choose Nothing needed for now on People | The row shows "Nothing needed for now · {date}" and Change |
| AC-54-09 | That choice | I later link a partner to the dream | The row is done by the partner; the choice is cleared |

**US-54-04 – In my language** (Khmer-first user)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-54-10 | Khmer is the language; 3 steps without a date | I read the Dates row | The whole detail is in Khmer with the number |
| AC-54-11 | Khmer | I read milestones | Dates in Khmer |

**US-54-05 – Progress worth seeing** (All)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-54-12 | The last core row becomes done | I return to the checklist | "Your core plan is ready." with Go to Today and See the timeline |
| AC-54-13 | A goal of this dream completed | I open Milestones | "Goal reached: {goal}. Add as a milestone"; choosing it prefills the form |
| AC-54-14 | A milestone | I choose ⋯ → Remove | It is removed with Undo |
| AC-54-15 | A dream "ផែនការ ២០២៧" | I download the PDF | The file name keeps the Khmer title and the date |
| AC-54-16 | A 360 px screen | I use the checklist | No sideways scroll; actions full width under each row |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-54-7).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test users who say correctly how complete a plan is and what to do next within 15 seconds | Usability test | 5 of 5 |
| KPI-02 | Test users who reach the exact missing item in two taps or fewer | Usability test | 5 of 5 |
| KPI-03 | Test users who find the dream that needs most work | Usability test | 5 of 5 within 30 seconds |
| KPI-04 | System Usability Scale (SUS) for the Plan checklist | Usability test | 80 or more |
| KPI-05 | Active dreams with a complete core plan | Database counts | 20% more than the baseline after 8 weeks |
| KPI-06 | Obstacles or partners archived within 7 days of creation without any use (a sign of records made to tick a row) | Database counts | Fewer than the baseline |
| KPI-07 | V54 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users use the checklist as described in §1.2 |
| A-02 | Missing items can be read with the queries the status service already runs |
| A-03 | "Nothing needed for now" needs one small per-dream table (dream, row key, note, date), added by a migration |

### 12.2 Constraints

- Core rows, `planReady` and inner blocker privacy unchanged (BR-54-02).
- Rows are never ticked by hand (BR-54-04).
- No book text in the interface.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 53 stage names for Fix in Build my plan (else BRD 35 names), BRD 41 record drawer |
| DEP-02 | Product owner answer to Q-54-3 before phase 2 |
| DEP-03 | Five test participants and a design reviewer, phases 1 and 3 |
| DEP-04 | Khmer reviewer, including counts and plurals |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | "Nothing needed for now" becomes an easy way to skip thinking about help | Medium | Medium | Shown beside the main action, not instead of it; dated and visible; "for now" wording; Q-54-3 |
| R-02 | Opening on "the dream that needs work" surprises users who expect the first dream | Low | Low | The switcher shows the choice; `?dreamId` always wins |
| R-03 | Changing the API's text fields breaks other callers | Low | Medium | Old fields kept one release (NFR-54-05) |
| R-04 | The celebration feels childish | Low | Low | Quiet style, shown once per dream |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-54-1 | Who is the named product owner? | Needed before sign-off |
| Q-54-2 | Should Strengths and gaps and Inner blockers move after the core rows (a change from BRD 8.1 order)? | Yes, under Make it stronger |
| Q-54-3 | Does "Nothing needed for now" on Resources needed count towards complete plans (FR-75)? | Yes; today's rule pushes users to invent obstacles |
| Q-54-4 | Should the checklist show inner blockers' count at all when the user has chosen not to name any? | Yes, as today (count only) |
| Q-54-5 | Should a "Keep it healthy" group (late steps, past dates) be added later? | Not in V54 (§7.6) |
| Q-54-6 | Should the page open on the dream that needs work, or always on the last dream viewed? | The dream that needs work |
| Q-54-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's page (FR-54-18); header line, dream switcher, summary, groups, rows, Dates row (FR-54-01 to 06); texts in the user's language (FR-54-10); one assistant button, loading and errors (FR-54-11, 12) | Baseline, then a clear picture |
| 2 | What is missing, row actions (FR-54-07, 08); Nothing needed for now with its migration (FR-54-09, after Q-54-3); PDF file name (FR-54-16) | Fix it from here |
| 3 | Core plan ready, milestones, milestone suggestion (FR-54-13 to 15); phone (FR-54-17); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-54-18, 19) | Progress worth seeing, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
