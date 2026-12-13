# BRD – Build my plan, step 2: inner blockers, looked at kindly and quickly (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Build my plan, step 2 (inner blockers)** user experience |
| Version | 57.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-57-1) |
| Parent documents | BRD 31 (stage 3 Inner blockers, DC-FR-19 to DC-FR-23, D-31-7: never diagnose, no AI, Ready or Skip), BRD 34 (own inner blockers, IB-FR-01 to IB-FR-13, D-34-8 linked to the draft's dream, D-34-11 private by default, D-34-12 no AI, at most 10 active), BRD 36 (inner blockers are about the person; gaps go on steps), [BRD 53](VMS_BRD_V53.0.0.md) (Build my plan UX: FR-53-07 inner blockers as a panel of stage 1), [BRD 56](VMS_BRD_V56.0.0.md) (stage 1 clarity), BRD 8 (FR-68 habits, at most three), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 57.0.0 | First draft. Looks closely at **step 2 of Build my plan**, where the user looks at what might hold them back inside before mapping the dream: the six-chain check, the chains named for this dream, the practice for each, the user's own blockers, and the choice to go on. **Amends BRD 53:** BRD 53 FR-53-07 folded this into stage 1 as a panel; V57 keeps it as its **own short step 2** (D-57-1), because users and the method treat it as a step, and adds a fast path so it costs seconds when nothing has changed. It changes no privacy rule (D-34-11), adds no AI (D-34-12), and keeps R-05 a Should | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has in step 2 of Build my plan: how easy it is to look honestly
at what holds them back, how quick and safe that feels, and whether it actually helps them follow the plan they are
about to make. Each requirement names the quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user understand what this step is for, what their result means, and what to do next? | E |
| **Efficient** | Can they take the check, name a blocker and move on without leaving Build my plan? | F |
| **Pleasant** | Does it feel kind, private and hopeful, not like a test they failed? | P |
| **Useful** | Does it leave them with one small practice that supports this dream's plan? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `InnerStage.tsx` (`chainsToWatch`: scores of 3 or less, at most
  two; a check older than 90 days is offered again), `utils/chains.ts` (six chains, six statements scored 1 to 5),
  `utils/assessmentContent.ts` (one practice and one page per chain), `InnerBlockerList.tsx` and
  `InnerBlockerForm.tsx` (own blockers: name, how it shows up, practice, linked chain, dream), `AssessmentPage.tsx`
  (where the check is taken), and R-05 in `PlanRuleService.java` (INNER_SKIPPED, Should). Each problem in §3.1 points
  at what the step does today.
- **BRD 53 and 56 are assumed built first**, except where D-57-1 amends BRD 53.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-57-7).

Assumption A-01: about half of users have no recent check when they reach step 2; most have 0 or 1 own blockers; many
feel unsure or a little exposed when asked what holds them back.

---

## 2. Executive summary

Step 2 asks the user, before they map their dream, to look at what might hold them back **inside** (gaps in knowledge,
skill or money come later, on the steps). It shows the latest six-chain check, names at most two chains with a practice
each, lists the user's own blockers, and ends with **I'm ready to plan** or **Skip for now**. The ideas are right and
privacy is handled well. Using it is harder than it needs to be:

- **The check is somewhere else.** **Take the 2-minute check** opens the Assessment page and leaves Build my plan. That
  page then offers **Strengths and Gaps**, not a way back to the plan, so many users will not return to step 2.
- **The result is not explained.** A chain such as "Fear of failure" appears with no word on why: not the user's own
  score, not the statement they rated.
- **The tone can sting.** Chain names are blunt labels ("Giving up too soon", "Settling for average") shown as a
  verdict, with a disclaimer in small grey text at the bottom.
- **Practices point away from this dream and this page.** "Rewrite your top dream's success definition", "log one fear
  in your Journal": each link leaves the builder, and none is about the dream being planned.
- **Naming a blocker is a full form.** **Add as my blocker** opens a five-field form (blocker, how it shows up, practice,
  linked chain, dream) inside a list with Edit, Archive, No longer holds me back and Make it a daily habit.
- **The end is unclear.** **I'm ready to plan** and **Skip for now** both move on; nothing says what "ready" means, and
  the step never says its contents are private.

V57 fixes these in three phases: **the check in place** (inline six-statement check, explained results, kind tone),
**one blocker, one practice** (quick capture, practice for this dream, practice as a habit), then **a clear, safe
finish** (privacy line, honest end, fast path, phone, accessibility, close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Check | **Take the 2-minute check** navigates to `/assessment`; the user leaves Build my plan | F |
| P-02 | Check | After the check, the Assessment page offers Strengths and Gaps and the fear journal, not a way back to the plan | F, E |
| P-03 | Result | "From your check on {date}" and up to two chain names; no score, no statement, no "why this one" | E |
| P-04 | Result | Chain names read as verdicts ("Fear of failure", "Giving up too soon"); the disclaimer is small grey text at the end | P |
| P-05 | Result | With a check but no chain at 3 or below: "None of the six chains holds you back much right now." and nothing else to do; the step still shows the full list and both buttons | F |
| P-06 | Practice | One fixed practice per chain, about "your top dream" or a page (Journal, Obstacles, Dreams, Today), never about the dream being planned | U |
| P-07 | Practice | **Open {page}** leaves the builder | F |
| P-08 | Own blockers | **Add as my blocker** opens a five-field form; two fields required (blocker, practice) | F |
| P-09 | Own blockers | The full management list (Active / Archived, Edit, Archive, No longer holds me back, Make it a daily habit, habit stop question) sits inside a planning step | E, F |
| P-10 | Text | The intro and the list's subtitle both explain that gaps go on the steps; three paragraphs before any action | E |
| P-11 | Privacy | Nothing on the step says that blockers are private (coach only with shared journals, never in the PDF, never sent to AI) | P |
| P-12 | End | **I'm ready to plan** and **Skip for now** both continue; "ready" is not explained; R-05 later warns only on Skip or nothing | E |
| P-13 | Repeat use | A user with a recent check and blockers already named for this dream still sees the whole step every time they build | F |
| P-14 | Errors | "Unable to load your check." with no Try again | P |
| P-15 | Stage | BRD 53 folds this into stage 1 as a panel; users and the method speak of it as a step of its own | E |
| P-16 | Phone | Long single page: intro, alert, chains, list, form, disclaimer, two buttons | E |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Users complete step 2 without leaving Build my plan | Test task (KPI-01) |
| OBJ-02 | Users understand why a chain is named for them | Test question (KPI-02) |
| OBJ-03 | The step feels kind and safe | Post-task rating (KPI-03), SUS (KPI-04) |
| OBJ-04 | More plans start with one named blocker and a practice | Database counts (KPI-05) |
| OBJ-05 | Returning users pass the step in seconds when nothing changed | Test time (KPI-06) |

---

## 4. Scope

### 4.1 In scope

- Step 2 of Build my plan (**Inner blockers**): its place in the stepper, intro, the six-statement check taken in
  place, the result, chain wording, practices, quick capture of one blocker, practice as a habit, the user's blockers
  for this dream, the privacy line, the end of the step, the fast path, errors, phone and accessibility, English and
  Khmer wording.
- A way back to the builder from the Assessment page when the check is started there from step 2.

### 4.2 Out of scope

Removed under step 2 of the method (see §7.6):

- AI on inner blockers or practices (D-34-12; Q-34-2 stays open).
- Changing the six chains, their statements or the 1-to-5 scale.
- Making step 2 required (R-05 stays a Should).
- Turning inner blockers into steps or obstacles (BRD 36: they are about the person, not the plan).
- The full blocker management (weekly check-ins, archive, history): stays on the Inner blockers page.

Unchanged: privacy (D-34-11), at most 10 active blockers, at most three habits (FR-68), blockers linked to the draft's
dream (D-34-8), never diagnose (D-31-7), D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope and D-57-1 | To be named (Q-57-1) |
| Design reviewer | Screens, tone, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording; kind tone in Khmer | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V57 gives them |
| --- | --- | --- |
| **First look** (no check yet) | Understand what holds them back, quickly | Six statements in place, a result in their own scores |
| **Wary** | Not feel judged or exposed | Kind chain wording, a clear privacy line, Skip without guilt |
| **Doer** | One thing to do that helps this dream | One practice about this dream, one tap to make it a habit |
| **Returning planner** | Not repeat what they did last month | Fast path: "Nothing changed? Continue." |
| **Coach** | Unchanged | Sees blockers only when journals are shared (D-34-11) |

---

## 6. Current-state vs future-state journey

| Moment | Current state | Future state (V57) |
| --- | --- | --- |
| Arrive | Three paragraphs, then an alert or result | Title **What might hold you back inside?** and one line: "Two minutes, private to you. Gaps in skill or money come later, on the steps." Then the step's state |
| No or old check | Alert with a button that leaves the builder | **The six statements in place**: "Rate each from 1 (not like me) to 5 (very like me)." Six rows of 1 to 5; **See my result** saves the check (same record as the Assessment page). **Not now** skips to the end |
| Result | Chain name, practice, date | "From your check on {date}." Up to two chains, each as a card: a kind title (§8 FR-57-05), "You rated '{statement}' {score} of 5.", one practice **for this dream**, and **This is me** / **Not really**. Other chains folded under "Your other results" |
| Nothing low | "None of the six chains holds you back much" and the full step | "Nothing stands out right now. Good." with **Continue** as the main action; own blockers still one tap away |
| Name a blocker | **Add as my blocker** → five-field form | **This is me** saves a blocker for this dream with the chain, its kind title and the practice (both editable later); **Add my own** opens a two-field form (what holds you back, one small practice), with the rest under More |
| Practice | Generic, leaves the page | Practice text that names this dream (e.g. "This week, do the first step of {dream} even if it might not work."), with **Make it a daily habit** (FR-68 limit) in place; links to other pages open in a new tab or come back here |
| Own list | Full management list | **For this dream ({n})**: names and practices, each with Edit; "Manage all inner blockers" opens the Inner blockers page (new tab) |
| Privacy | Not said | A line under the title: "Private. Your coach sees this only if you share your journals. Never in your plan PDF. Never sent to AI." |
| Finish | I'm ready to plan / Skip for now | **Continue to goals** (records Looked); **Skip for now** (records Skipped, R-05 warns later as today). A line under the buttons says what each means |
| Return visit | Whole step again | With a check under 90 days and at least one blocker or a Looked choice for this dream: "You looked at this on {date}. Nothing changed?" with **Continue** and **Look again** |

---

## 7. Business requirements

The five-step method is applied to the step 2 UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-57-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-57-02 | No change alters privacy (D-34-11), adds AI (D-34-12), diagnoses (D-31-7), or makes the step required (R-05 Should) | Product owner | Trust |
| BR-57-03 | Step 2 is tested with five users before changes ship, and again after | Design reviewer | Measure first |
| BR-57-04 | Inner blockers keep a step of their own in Build my plan (D-57-1) | Product owner (this request) | P-15 |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-57-05 | Remove the need to leave Build my plan to take the check | Planner | P-01, P-02 |
| BR-57-06 | Remove the full management list from the step | Design reviewer | P-09 |
| BR-57-07 | Remove the repeated explanation of gaps vs blockers | Design reviewer | P-10 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-57-08 | Naming a blocker takes one tap from a result, or two short fields | Planner | P-08 |
| BR-57-09 | Each result explains itself with the user's own score and statement | Planner | P-03 |
| BR-57-10 | Words are kind and hopeful; privacy is said plainly at the top | Design reviewer | P-04, P-11 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-57-11 | A returning user with nothing new passes the step in one tap | Planner | P-13 |
| BR-57-12 | A practice becomes a daily habit in one tap | Planner | P-06 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-57-13 | Practices name the dream being planned, from a template per chain (no AI) | Planner | P-06 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| AI-written practices for this dream | D-34-12; needs consent and a decision on Q-34-2 | Q-34-2 is answered yes |
| A longer, deeper check | Two minutes is the promise; depth lives on the Assessment page | Users ask for more detail |
| A score chart in the step | Two named chains with their statement say enough; a chart invites comparison and worry | – |
| Make step 2 required | The user decides (R-05 Should, D-31-7) | – |
| Turn a blocker into a plan step | Breaks BRD 36; a habit is the right home for a practice | – |
| Keep BRD 53's panel in stage 1 | Users and the method treat it as a step (D-57-1) | Test users find two steps too many (Q-57-2) |

Kept, but **simplified**: up to two chains shown (as today); the other four folded.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-57-01 | **D-57-1, a step of its own**: Build my plan has seven steps: Your dream, **Inner blockers**, Goals, Steps, Tasks, When, Check and add. This amends BRD 53 FR-53-01 (stage list) and FR-53-07 (panel). The INNER stage value and `?stage=INNER` keep opening this step. Its stepper mark: Done (Looked), Skipped, or To do | E | 4 | Must |
| FR-57-02 | **Intro**: title "What might hold you back inside?" and one line "Two minutes, private to you. Gaps in skill or money come later, on the steps." The separate list subtitle repeating this is removed | E | 7 | Must |
| FR-57-03 | **Privacy line** under the intro: "Private. Your coach sees this only if you share your journals. Never in your plan PDF. Never sent to AI." (states D-34-11 and D-34-12; wording reviewed by the Khmer reviewer) | P | 10 | Must |
| FR-57-04 | **Check in place**: with no check or one older than 90 days, the six statements of `CHAINS` show in the step with a 1-to-5 choice each ("1 = not like me, 5 = very like me"), and **See my result** saves through the existing check endpoint (`saveChainAssessment`), the same record the Assessment page shows. **Not now** moves to the end of the step. An old check shows its date and **Take it again** | F | 5 | Must |
| FR-57-05 | **Kind chain titles** (display only; chain keys and stored labels unchanged): Settling for average → "Aiming lower than you could"; Fear of failure → "Holding back in case it fails"; Avoiding criticism → "Worrying what others will say"; Misplaced priorities → "Time going to the loudest things"; Giving up too soon → "Stopping when progress is slow"; Unclear vision → "Not yet sure what you want". Final wording with the design and Khmer reviewers (Q-57-4) | P | 10 | Must |
| FR-57-06 | **Explained result**: each named chain (rule unchanged: scores 3 or less, lowest first, at most two) shows "You rated '{statement}' {score} of 5." The other chains fold under "Your other results" with their score. Nothing low: "Nothing stands out right now. Good." with Continue as the main action | E | 9 | Must |
| FR-57-07 | **Practice for this dream**: each chain's practice is a template that names the dream being planned (no AI), e.g. Fear: "This week, do one small part of '{dream}' even if it might not work, and note what happened."; Vision: "Read the success line of '{dream}' and make it something you could check."; Priorities: "Give '{dream}' one protected half-hour this week." Original wording for all six; the old practice stays as the habit text default | U | 13 | Must |
| FR-57-08 | **This is me / Not really**: **This is me** saves an inner blocker for this dream (D-34-8) with the chain, its kind title as the blocker and the practice; it shows as saved with **Edit** and **Undo**. **Not really** folds the card ("OK, not this one"). The 10-active limit message is shown in place when reached | F | 8 | Must |
| FR-57-09 | **Add my own**: a short form with **What holds you back?** and **One small practice** (both required, as today); **More** opens how it shows up and linked chain; dream is fixed to this dream | F | 8 | Must |
| FR-57-10 | **Make it a daily habit**: on each saved blocker in the step, one tap creates a habit from its practice (existing IB habit link, FR-68 limit of three with the habits page's message in place) and shows "Added to Today's habits." with Undo | U | 12 | Must |
| FR-57-11 | **For this dream ({n})**: a compact list of this dream's and all-dreams' active blockers (name and practice, Edit); archive, history and check-ins stay on the Inner blockers page, linked as "Manage all inner blockers" (opens in a new tab) | E | 6 | Must |
| FR-57-12 | **Links keep the user in the builder**: links to other pages (Journal, Inner blockers page, Assessment) open in a new tab. When the Assessment page is opened with `?from=build&dreamId={id}`, it shows **Back to your plan** after saving | F | 5 | Must |
| FR-57-13 | **End of the step**: **Continue to goals** (records Looked, the old READY) and **Skip for now** (records Skipped). Under them: "Continue: you have looked at this. Skip: you can come back from the stepper; your plan check will remind you once." R-05 unchanged | E | 10 | Must |
| FR-57-14 | **Fast path**: with a check under 90 days and either a blocker for this dream or a Looked choice in an earlier draft for this dream, the step opens on "You looked at this on {date}." with the named blockers (names only) and **Continue** / **Look again** | F | 11 | Must |
| FR-57-15 | **Errors**: a failed load shows **Try again** in place; a failed save of the check keeps the ratings and shows Try again | P | 10 | Must |
| FR-57-16 | **Phone (below 600 px)**: one statement per row with five large choices (44 px); chain cards full width; Continue / Skip sticky at the bottom; the privacy line stays visible above the check | E | 8 | Must |
| FR-57-17 | **API**: no new endpoints; the draft's `innerBlockers` values READY and SKIPPED are shown as Looked and Skipped; the Assessment page accepts `from` and `dreamId` query values for the return link; the stage list change follows BRD 53 FR-53-20 with INNER kept | – | 4 | Must |
| FR-57-18 | **Usability test**: `docs/UX_TEST_PLAN_STEP2.md`, five tasks (take the check and say why a chain was named; save one blocker with a practice for this dream; make it a daily habit; skip the step and find it again; return a week later and pass the step), five users before (phase 1) and after (phase 3), with a 1-to-5 "how did this feel?" after each task | U | 3 | Must |
| FR-57-19 | Docs: `UAT_V57.md`, user guide (Build my plan, Inner blockers step), CHANGELOG (including the BRD 53 amendment), `km-review-v57.csv` (kind titles, practices, privacy line) | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-57-01 | Performance | The step opens in under 500 ms with the latest check and blockers; saving the check or a blocker in under 500 ms |
| NFR-57-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Each statement is a radio group with its statement as the label; results are text, never colour alone; saves and Undo are announced |
| NFR-57-03 | Privacy | D-34-11 and D-34-12 unchanged: no inner blocker text in AI requests, the plan PDF, reports or admin views; coach only with shared journals; the check result stays private as today |
| NFR-57-04 | Tone | Every string in the step is reviewed by the design reviewer for kind, non-diagnostic wording, and by the Khmer reviewer in Khmer (D-31-7) |
| NFR-57-05 | Security | Endpoints used are user-scoped (404 otherwise) and in the access sweep |
| NFR-57-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-57-01 – Take the check without leaving** (First look)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-57-01 | No check yet | I open step 2 | The six statements with 1 to 5 choices are in the step; no page change |
| AC-57-02 | I rate all six and choose See my result | – | The check is saved (the Assessment page shows it too) and the result appears in the step |
| AC-57-03 | I rated "I try things even when they might not work" 2 | I read the result | "Holding back in case it fails" with "You rated '…' 2 of 5." and a practice naming my dream |
| AC-57-04 | All scores 4 or 5 | I see the result | "Nothing stands out right now. Good." with Continue |

**US-57-02 – Name one blocker and one practice** (Doer)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-57-05 | A named chain | I choose This is me | A blocker for this dream is saved with the kind title and practice; Edit and Undo show |
| AC-57-06 | That blocker | I choose Make it a daily habit | A habit is created; "Added to Today's habits." with Undo |
| AC-57-07 | Three habits already | I choose Make it a daily habit | The habits limit message shows in place; nothing is created |
| AC-57-08 | I choose Add my own | – | Two fields; More shows the others; dream fixed to this dream |

**US-57-03 – Feel safe** (Wary)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-57-09 | I open step 2 | – | The privacy line is under the title, before any question |
| AC-57-10 | I choose Skip for now | – | Goals opens; the step's mark says Skipped; Check and add shows R-05 once, as today |

**US-57-04 – Return quickly** (Returning planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-57-11 | A check 20 days old and one blocker for this dream | I open step 2 | "You looked at this on {date}." with the blocker's name, Continue and Look again |
| AC-57-12 | I start the check on the Assessment page from step 2 | I save it | Back to your plan returns to step 2 with the new result |
| AC-57-13 | An old draft at stage INNER, or `?stage=INNER` | I open it | Step 2 opens |
| AC-57-14 | A 360 px screen | I rate the six statements | Large choices; no sideways scroll; Continue and Skip stay visible |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no blocker text, D-23-3,
D-34-11). Targets are proposals (Q-57-7).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test users who complete step 2 (check and result) without leaving Build my plan | Usability test | 5 of 5 |
| KPI-02 | Test users who can say why a chain was named for them | Usability test | 5 of 5 |
| KPI-03 | Average "how did this feel?" (1 to 5) across step 2 tasks | Usability test | 4 or more |
| KPI-04 | System Usability Scale (SUS) for step 2 | Usability test | 80 or more |
| KPI-05 | Plans added with at least one active inner blocker for the dream | Database counts | Double the baseline after 8 weeks |
| KPI-06 | Time to pass step 2 on a return visit with nothing changed | Usability test | Under 10 seconds |
| KPI-07 | V57 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users reach step 2 as described in §1.2 |
| A-02 | The check endpoint used by the Assessment page can be called from the builder with the same request |
| A-03 | The existing blocker-to-habit link (BRD 34) can be called from the step |

### 12.2 Constraints

- Privacy, no AI, no diagnosis, R-05 Should (BR-57-02).
- Chains, statements and scale unchanged; kind titles are display text only.
- No book text in the interface; titles and practices are original.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 53 built, with D-57-1 applied to its stage list |
| DEP-02 | Product owner agreement to D-57-1 (amending BRD 53) before phase 1 |
| DEP-03 | Design and Khmer reviewers for tone (NFR-57-04) |
| DEP-04 | Five test participants, phases 1 and 3 |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Seven steps feel long again (BRD 53 aimed for six) | Medium | Low | Fast path; step 2 takes seconds when nothing changed; Q-57-2 |
| R-02 | Kind titles soften the message too much | Low | Low | The user's own statement and score sit under each title |
| R-03 | Showing scores worries some users | Medium | Medium | Only the two named chains show a score up front; the rest folded; privacy line; never "bad" or red |
| R-04 | One-tap This is me saves blockers the user did not mean | Low | Low | Undo, Edit, and the Inner blockers page to archive |
| R-05 | Practices naming the dream read oddly for long titles | Medium | Low | Quote the dream's short title; Khmer review of templates |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-57-1 | Who is the named product owner? | Needed before sign-off |
| Q-57-2 | Agree D-57-1: inner blockers stay a step of their own (seven steps), amending BRD 53? | Yes |
| Q-57-3 | Should the check in the step count as the user's check on the Assessment page (one record)? | Yes, same record |
| Q-57-4 | Are the six kind titles right in English and Khmer? | Design and Khmer reviewers to confirm |
| Q-57-5 | Should a blocker from a chain default to this dream or to all dreams? | This dream (D-34-8) |
| Q-57-6 | Should the fast path also need the user's last check to name no new low chain? | Yes; a new low chain opens the full step |
| Q-57-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's step 2 (FR-57-18); step of its own (FR-57-01); intro, privacy line (FR-57-02, 03); check in place, kind titles, explained result (FR-57-04 to 06); errors (FR-57-15); Assessment return link (FR-57-12, part) | Baseline, then the check in place |
| 2 | Practice for this dream, This is me, Add my own, daily habit, For this dream list (FR-57-07 to 11); links in new tabs (FR-57-12) | One blocker, one practice |
| 3 | End of the step, fast path (FR-57-13, 14); phone (FR-57-16); API notes (FR-57-17); second test; UAT, Khmer, user guide, CHANGELOG (FR-57-18, 19) | A clear, safe finish, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
