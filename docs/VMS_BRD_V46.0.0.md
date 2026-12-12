# BRD – Streamline: an easier, faster, clearer review (user experience)

Dec 12, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Streamline user experience |
| Version | 46.0.0 – Draft |
| Date | 12 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-45-1 still open; see Q-46-1) |
| Parent documents | [Streamline consolidated BRD](VMS_BRD_Streamline_Consolidated.md) (BRD 27, 30, 32 as built), [BRD 45](VMS_BRD_V45.0.0.md) (results and report, built 12 Dec 2026), BRD 26 and 41 (interface styles), BRD 37 (sidebar) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 46.0.0 | First draft. Changes from V45: V45 measured *whether* Streamline pays off and tightened the method. V46 is about the **experience of doing a review**: finding it, starting it, moving through a stage, knowing what is left, and finishing. It changes no stage rule | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has when they use Streamline. This BRD judges it on four
qualities, and every requirement names the one it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Can a first-time user finish a review without help? | E |
| **Efficient** | How much time and how many actions does a review take? | F |
| **Pleasant** | Does it feel calm and safe, never confusing or punishing? | P |
| **Useful** | Does the user get what they came for: a smaller, faster plan? | U |

### 1.2 Evidence and assumptions

The request gave the goal (better UX) but no usage data. V45's report was built today, so there is no 30-day
baseline yet. This BRD therefore rests on:

- **A heuristic review of the screens as built** (12 Dec 2026): the Streamline page, the review page, the five stage
  panels, the AI panel, the summary and the start flow. Each finding in §3.1 points at what the screen does today.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-46-4).
- **Measure before changing:** phase 1 runs a five-person usability test on the current screens and adds the UX
  counts to the V45 report, before any screen changes ship.

Assumption A-01: the main user is the **Planner** persona from BRD 45 (one person, a few goals, many steps), using a
laptop most of the time and a phone sometimes.

---

## 2. Executive summary

Streamline works. Its rules are sound and its AI help is broad. But doing a review is harder than it needs to be:

- An **open review is easy to lose**. On the Streamline page it sits below AI picks, rule cards and the results card.
- **Starting is one click with no preview**. A goal's menu creates the review at once. A wrong click can only be
  undone with **Abandon**, which then counts as an abandoned review in the V45 report.
- **The user cannot see what is left in a stage.** Stage 1 shows no "answered so far" count. The user finds the
  gaps only by pressing **Done, next stage** and reading a list of codes in an error at the top of the panel.
- **Stage 1 is heavy**: four fields and a tick box for every step and task, saved silently when the field loses
  focus.
- **The same words mean two things.** The stage button **Not needed…** (skip a stage) sits on the same page as the
  verdict **Not needed** (cut an item).
- **Finishing is flat.** The summary appears, but there is no clear next action, and the way back goes to the
  Streamline list, not to the goal the user came from.

V46 fixes these in three phases: **find and finish**, **move through a stage**, then **phone, accessibility and
close-out**. Every stage rule stays as it is: the hard stage lock (D-27-3), named owners (BR-45-03), counts not
percentages (D-27-5), AI as suggestion only (D-30-1).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 12 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Streamline page | Order: AI picks → rule cards → results → reviews list. Open and finished reviews are mixed in one list. Nothing says "continue" | E, F |
| P-02 | Goal, step and Vision Map menus | **Streamline** creates the review at once (`/streamline/new` starts it on load). No preview of how many items or how long it takes | P, E |
| P-03 | Start, when a review is already open | The error "This already has an open Streamline review. Finish or abandon it first." The user must go and find it | E, F |
| P-04 | A review started by mistake | The only way out is **Abandon**. It stays in the list and counts as abandoned in the V45 report, which skews KPI-02 | P, U |
| P-05 | Every stage | No count of what is done and what is left. **Done, next stage** is the only check | E, F |
| P-06 | Stage completion refused | The reason (for example "Answer who asked for it … for: T-003, T-007, S-002") appears near the top of the stage panel, between the AI panel and the items, far from the button and from the rows named | E, P |
| P-07 | Stage 1 | Each row has source, name, why, verdict and (V45) a role tick box. 30 items means 120+ controls. Bulk answer needs ticking rows first | F |
| P-08 | Stage 1 | Choosing **Myself** still needs a typed name ("Me") or the stage cannot finish | F |
| P-09 | Stage 1 to 5 | Fields save on blur with no "Saved" sign; a failure shows at the top of the panel | P |
| P-10 | Stage panel | The AI panel loads by itself (D-30-5) and sits above the items. On a phone the user scrolls past it before seeing any item | F |
| P-11 | Stage panel | The intro and two prompts show in full on every visit, also for experienced users | F |
| P-12 | Wording | **Not needed…** (skip stage) vs verdict **Not needed**; "Median days from start to done", "Shorten the loop", "Batch", "Merge into", "Abandon" | E, P |
| P-13 | Stage 4 with no finished tasks | Shows "Not enough finished tasks yet" with nothing else to do; the user must invent a skip reason | E |
| P-14 | After stage 5 | The summary appears above the stage 5 panel. No "what next"; **All reviews** goes to the Streamline list, not back to the goal | U, F |
| P-15 | Phone (360 px) | The five-stage stepper scrolls sideways | E |
| P-16 | Empty Streamline page | "Open a goal or step and choose Streamline" sends the user away to start | F |
| P-17 | Leaving mid-review | Nothing tells the user their answers are kept and they can come back | P |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | More started reviews get finished | Completion rate (KPI-01) |
| OBJ-02 | A review takes less of the user's time | Median days from start to finish; stage 1 time in the usability test (KPI-02, KPI-03) |
| OBJ-03 | Fewer dead ends and surprises | Refused stage completions per review; reviews cancelled vs abandoned (KPI-04, KPI-05) |
| OBJ-04 | First-time users finish without help | Usability test task success and SUS score (KPI-06, KPI-07) |

---

## 4. Scope

### 4.1 In scope

- The Streamline page, the start flow, the review page, the five stage panels, the AI panel's placement, the summary
  and the way back.
- Plain wording for Streamline labels, in English and Khmer.
- Phone layout of the review page.
- Three UX counts added to the V45 report, and one usability test before and after.

### 4.2 Out of scope (removed under step 2, see §7.6)

- Any change to stage rules, the stage order or what a stage requires.
- New AI features or new automation.
- A guided tour, animations, celebrations or badges.
- Keyboard shortcuts for verdicts.
- Changes to the coach view beyond what the shared components bring.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the feature | To be named |
| Product owner | Decides scope; reads the report | To be named (Q-46-1) |
| Design reviewer | Screens, accessibility, the usability test | To be named |
| Khmer reviewer | Khmer wording, above all the renamed labels | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V46 gives them |
| --- | --- | --- |
| **Planner, first review** | Understand what to do and finish once | A preview before starting, a clear count of what is left, plain words |
| **Planner, returning** | Get through a review quickly | Continue card, shorter stage 1, collapsed tips and AI panel, Myself without typing |
| **Planner on a phone** | Answer a few items on the move | A compact stage header, items before the AI panel |
| **Coach** | Read a participant's review | The same clearer layout, read-only (D-27-10) |
| **Product owner** | Know whether the review is getting easier | Completion time, refused completions and cancellations in the report |

---

## 6. Current-state vs future-state journey

| Moment | Current state (V45) | Future state (V46) |
| --- | --- | --- |
| Find | Open reviews mixed into one list below suggestions | **Continue** card at the top for each open review, with its stage and what is left |
| Start | One click creates the review | A **preview**: anchor, steps, tasks, estimated hours, "about N minutes", then **Start**. If a review is already open: **Continue it** |
| Wrong start | Abandon; counts as abandoned | **Cancel** while nothing has been changed; not shown in lists, not counted as abandoned |
| In a stage | No count; Done is the only check | "**12 of 30 answered**", a **Show what's left** filter, and the reason next to the Done button |
| Stage 1 row | Source, name, why, verdict, tick box | Verdict first; name only when needed; **Myself** fills itself; "why" under **Add a reason** |
| Saving | Silent | "Saving…" then "Saved" for the page; a failure shows on the row |
| AI panel | Open above the items | One line ("6 suggestions · Show") above the items; open state kept for the session |
| Tips | Always open | Open on a user's first review, collapsed after |
| Skip a stage | **Not needed…** | **Skip this stage…** (reason still required) |
| Stage 4, no data | A note | The note, plus **Skip this stage** with a suggested reason the user can edit |
| Finish | Summary above stage 5 | A **finish screen**: summary first, then **Open the goal**, **Streamline another** (top suggestion), **See all reviews** |
| Phone | Sideways stepper | "Stage 2 of 5: Delete" with previous and next |

---

## 7. Business requirements

The five-step method is applied to the UX itself: question each pain, delete what is not needed, simplify what is
left, make it faster, and only then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-46-01 | Every change must make a review easier, faster, more pleasant or more useful (§1.1), and name which | Product owner | Keeps UX work from becoming decoration |
| BR-46-02 | No change may weaken a stage rule: the stage lock, named owners, counts not percentages, AI as suggestion only | Product owner (D-27-3, BR-45-03, D-27-5, D-30-1) | Speed must not come from skipping the method |
| BR-46-03 | The current screens are tested with five users **before** any change ships, and again after | Design reviewer | Measure first; §1.2 |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-46-04 | A review with no change made yet can be **cancelled**. It leaves the lists and does not count as abandoned | Product owner | P-04: a wrong click should cost nothing |
| BR-46-05 | Remove the second meaning of "Not needed": the stage action becomes **Skip this stage** | Design reviewer | P-12 |
| BR-46-06 | Stop asking for a typed name when the source is **Myself** | Planner | P-08: the answer is already known |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-46-07 | Stage 1 rows lead with the verdict and show only the fields the chosen source needs | Planner | P-07 |
| BR-46-08 | Plain words for the hardest labels (§8, FR-46-15), checked in Khmer | Khmer reviewer | P-12 |
| BR-46-09 | One place for the review's errors: next to what caused them | Design reviewer | P-06, P-09 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-46-10 | The user can always see what is left in the current stage and jump to it | Planner | P-05, P-06 |
| BR-46-11 | An open review is one click from the Streamline page and from the anchor's menu | Planner | P-01, P-03 |
| BR-46-12 | Items come before the AI panel and the tips on every screen size | Planner on a phone | P-10, P-11 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-46-13 | The V45 report counts the time to finish, refused stage completions and cancellations, so UX change is measured without asking anyone | Product owner | OBJ-01 to OBJ-03 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Guided tour or walkthrough | The stage intro already explains each stage; a tour adds screens, not clarity. V45 deleted it for the same reason | The usability test shows first-time users stuck before stage 1 |
| Celebration on finish (confetti, badges) | No user asked; conflicts with a calm tone | Users ask for it |
| Default answers in stage 1 ("Myself · Needed" for all) | Would let users skip the questioning (BR-46-02). Bulk answer already exists | Never; it defeats stage 1 |
| Turn off the stage lock for experienced users | Breaks D-27-3 | The product owner reopens D-27-3 |
| Keyboard shortcuts for verdicts | No request; buttons and Tab already work | The test shows keyboard users are slow |
| A separate "quick review" mode | Two flows to learn and test; the compact row gives the speed | KPI-03 misses its target after V46 |
| Sidebar badge with open reviews | The Dashboard already shows open reviews; the continue card covers the Streamline page | Users miss open reviews after V46 |
| Visual redesign | Interface styles (BRD 26, 41) already apply; this is about flow, not look | – |

Kept, but **simplified**: the start preview shows counts and one time estimate, no charts and no item list.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-46-01 | **Continue card**: at the top of the Streamline page, one card per open review: anchor title, "Stage N of 5: name", what is left in that stage, **Continue**. Finished and abandoned reviews follow under **Past reviews** | E, F | 11 | Must |
| FR-46-02 | **Start preview**: the goal, step and Vision Map menus, rule cards, AI picks, the nudge and the monthly link open a preview: anchor, open steps, open tasks, estimated hours, "about N minutes" (Q-46-2), a one-line explanation of the five stages, **Start review** and **Not now**. The origin (V45) is recorded only when Start is pressed | P, E | 11 | Must |
| FR-46-03 | **Already open**: the preview of an anchor with an open review says so and offers **Continue review**. The start endpoint returns the open review's id with its refusal, so the screen never shows a dead end | E, F | 11 | Must |
| FR-46-04 | **Cancel**: while no item has been answered, decided or changed and no stage is done, the review page offers **Cancel this review** (one confirm). Status becomes Cancelled; it is hidden from lists, cards and counts, kept in the database (BR-12) | P, U | 4 | Must |
| FR-46-05 | **Stage progress**: each stage shows a count of items handled ("12 of 30 answered", "8 of 11 decided") from the server's own completion rule, so the screen and the rule never disagree | E, F | 10 | Must |
| FR-46-06 | **Show what's left**: one switch filters the stage to items still needing an answer or decision. When the user presses Done with items left, the stage stays, the filter turns on, and the reason shows **next to the button** and the first item gets focus | E, F, P | 9, 10 | Must |
| FR-46-07 | **Compact stage 1 row**: verdict (Needed / Not sure / Not needed) first, then source. The name field appears only when the source needs a person (V45) and shows the role tick box under it. "Why is it needed?" sits under **Add a reason**, open when it already has text | F | 7 | Must |
| FR-46-08 | **Myself fills itself**: choosing Myself saves the owner as the user's own name. The server does this, so bulk answers and AI drafts behave the same | F | 6 | Must |
| FR-46-09 | **Save state**: a page-level status says "Saving…", then "All changes saved", announced politely to screen readers. A failed save shows its message on the row, keeps the typed value and offers **Try again** | P | 9 | Must |
| FR-46-10 | **AI panel collapsed**: one line above the items ("6 suggestions for this stage · Show"); expanding it shows the panel as today. Loading still happens by itself (D-30-5). The choice is kept for the browser session | F | 12 | Must |
| FR-46-11 | **Tips collapsed**: the stage intro line always shows; the two prompts sit under **Tips**, open on a user's first review and closed once they have one completed review | F | 12 | Should |
| FR-46-12 | **Skip this stage**: the stage action is renamed; the dialog and the stage's state say "Skipped: {reason}". The data value stays `NOT_NEEDED` | E | 5 | Must |
| FR-46-13 | **Stage 4 with no data**: when no task has a start-to-done time, the stage says why and offers **Skip this stage** with the editable reason "Not enough finished tasks to measure yet" | E | 10 | Should |
| FR-46-14 | **Finish screen**: after stage 5, the page shows the summary first, then **Open the goal** (or step), **Streamline another** (the top rule card, if any) and **See all reviews**. Stage details sit under **See what you did in each stage** | U, F | 11 | Must |
| FR-46-15 | **Plain words** (English and Khmer): "Median days from start to done" → "Usual days from start to done"; "Shorten the loop" → "Get feedback earlier"; "Batch" → "Do similar tasks together"; "Merge into" → "Combine with"; "Abandon" → "Stop this review"; "Not needed…" → "Skip this stage…". Data values do not change | E, P | 8 | Must |
| FR-46-16 | **Way back**: the review page shows a link to its goal or step ("Goal G-003: Save a deposit") as well as **All reviews** | F | 11 | Should |
| FR-46-17 | **Phone layout**: below 600 px the stepper becomes "Stage 2 of 5: Delete" with previous and next buttons and the stage list in a menu. Locked stages still show as locked | E | 12 | Must |
| FR-46-18 | **Start from the Streamline page**: the empty state and the page header offer **Choose a goal or step**, a searchable list of the user's open goals and steps, which opens the preview | F | 11 | Should |
| FR-46-19 | **Reassurance**: under the stage header, one line: "Your answers are saved as you go. You can leave and come back." Shown until the user's first completed review | P | 9 | Should |
| FR-46-20 | **Report counts** (V45 report, same privacy rules): median days from start to finish of completed reviews, refused stage completions per completed review, and reviews cancelled. Cancelled reviews are left out of started and abandoned | U | 13 | Must |
| FR-46-21 | **Usability test**: a script (`docs/UX_TEST_STREAMLINE.md`) with five tasks, run with five users on the current screens (phase 1) and on V46 (phase 3), recording task success, time and SUS | U | 3 | Must |
| FR-46-22 | Docs: `UAT_STREAMLINE.md` gains the V46 cases; user guide, API, CHANGELOG, `km-review-v46.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-46-01 | Performance | The start preview opens in under 1 s for a goal with 200 open tasks. Stage progress adds no extra request: it comes with the review |
| NFR-46-02 | Responsiveness | A stage 1 answer shows "Saved" within 1 s on a normal connection; the screen never waits for the save before the next field can be used |
| NFR-46-03 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Progress and save state are text and announced; focus moves to the first item left when Done is refused; collapsed panels are real buttons with expanded state |
| NFR-46-04 | Consistency | Stage progress and stage completion use one server rule; no copy of the rule in the frontend |
| NFR-46-05 | Security and privacy | The preview and cancel endpoints are user-scoped (404 for another user's anchor or review); a coach cannot cancel. The report keeps the minimum group of 5 (D-23-3) |
| NFR-46-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate, and `e2e/streamline.e2e.ts` (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-46-01 – Pick up where I left off** (returning Planner)
As a planner, I want my open review at the top of the Streamline page, so I can continue in one click.

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-46-01 | I have one open review at stage 2 with 3 items undecided | I open the Streamline page | A Continue card is first and says "Stage 2 of 5: Delete · 3 left" |

**US-46-02 – Know what I am starting** (first-time Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-46-02 | A goal with 6 open steps and 24 open tasks | I choose Streamline from its menu | A preview shows 6 steps, 24 tasks, the estimated hours and a time estimate; no review exists until I press Start review |
| AC-46-03 | That goal already has an open review | I choose Streamline again | The preview offers Continue review and opens the open review |
| AC-46-04 | I started a review and changed nothing | I choose Cancel this review and confirm | It is gone from the list and the Continue card; the report counts it as cancelled, not abandoned |
| AC-46-05 | I answered one item | I open the review page | Cancel is not offered; Stop this review is |

**US-46-03 – See what is left** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-46-06 | Stage 1 with 30 items, 27 answered | I look at the stage | It says "27 of 30 answered" |
| AC-46-07 | The same stage | I press Done, next stage | The stage stays; only the 3 unanswered items show; the reason is next to the button; focus is on the first of them |
| AC-46-08 | A save fails for one item | – | That row says why, keeps my text and offers Try again; the page status does not say "All changes saved" |

**US-46-04 – Answer stage 1 faster** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-46-09 | An item | I choose Needed and Myself | It counts as answered; my name is saved as the owner without typing |
| AC-46-10 | An item | I choose a partner as the source | The person's name field and the role tick box appear (V45 unchanged) |
| AC-46-11 | Five items selected | I bulk-answer Myself, Needed | All five are answered with my name as owner |

**US-46-05 – Clear words and calm screens** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-46-12 | Any stage | I read the page | The stage action reads Skip this stage…; the verdict reads Not needed; no other label uses "Not needed" |
| AC-46-13 | The AI panel has 6 suggestions | The stage opens | One line shows "6 suggestions for this stage · Show" above the items; the items are visible without scrolling on a laptop |
| AC-46-14 | Stage 4 with no measured tasks | I open it | It explains why and offers Skip this stage with a reason I can edit |

**US-46-06 – Finish well** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-46-15 | Stage 5 done | The review completes | The finish screen shows the summary, Open the goal, Streamline another (if a suggestion exists) and See all reviews |

**US-46-07 – Use it on a phone** (Planner on a phone)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-46-16 | A 360 px screen | I open a review | "Stage 1 of 5: Question" with previous and next; no sideways scroll; locked stages say Locked |

**US-46-08 – Know whether it got easier** (Product owner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-46-17 | I hold View Streamline report | I open the report | It shows median days to finish, refused completions per completed review and cancelled reviews; groups under 5 users stay hidden |
| AC-46-18 | Phase 1 and phase 3 tests are run | – | `UX_TEST_STREAMLINE.md` holds both results side by side |

**Coach** (read-only, D-27-10)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-46-19 | A coach opens a participant's review | – | They see progress counts and the new layout, and no Cancel, Skip, Done or save controls; the cancel endpoint answers 404 for them |

---

## 11. Success metrics / KPIs

Baselines come from the phase 1 usability test and the first 30 days of the V45 report. Targets are proposals
(Q-46-4).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Completed ÷ started reviews (cancelled left out) | V45 report | +15 points against the 30-day baseline |
| KPI-02 | Median days from start to finish | V46 report count | 25% lower than baseline |
| KPI-03 | Time to answer stage 1 for a 20-item step | Usability test | Under 5 minutes for 4 of 5 users |
| KPI-04 | Refused stage completions per completed review | V46 report count | Under 0.5 |
| KPI-05 | Share of ended-early reviews that are cancels rather than abandons | V46 report count | Watch only; explains KPI-01 |
| KPI-06 | Usability test: users who finish a first review without help | Usability test | 5 of 5 |
| KPI-07 | System Usability Scale (SUS) | Usability test | 75 or more (68 is the usual average) |
| KPI-08 | V46 UAT cases with a recorded result; Khmer strings reviewed | UAT script, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | The main user is the Planner (§1.2), mostly on a laptop |
| A-02 | Five test users find most usability problems in a flow this size; the test is moderated by the design reviewer |
| A-03 | "About N minutes" can be estimated from the item count (Q-46-2); it is shown as a rough guide, never a promise |
| A-04 | Filling the owner with the user's own name for Myself does not weaken stage 1: the user still chooses the source and verdict |

### 12.2 Constraints

- Stage rules, stage order and the AI rules do not change (BR-46-02).
- No Elon Musk name in the interface (D-27-11).
- Archive, never hard delete: Cancelled is a status, not a deletion (BR-12).
- Counts, never percentages, in user-facing results (D-27-5).

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | V45 deployed (origin, report) before the phase 1 baseline |
| DEP-02 | Five test participants and a design reviewer for phases 1 and 3 |
| DEP-03 | Khmer reviewer for the renamed labels |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Faster stage 1 leads to careless answers | Medium | Medium | No defaults for verdict or source (§7.6); V45 named-owner share (KPI-05 of V45) is watched |
| R-02 | Cancel is used to hide reviews the user gave up on | Low | Low | Cancel only while nothing changed (FR-46-04) |
| R-03 | Collapsing the AI panel lowers use of suggestions | Medium | Low | The count stays visible; compare accepted cards before and after |
| R-04 | Renamed labels confuse users of earlier versions | Low | Low | User guide note; data values unchanged |
| R-05 | Five-user test too small to show differences | Medium | Medium | Treat test results as direction, the report as evidence |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-46-1 | Who is the named product owner (still open from Q-45-1)? | Needed before sign-off |
| Q-46-2 | How should "about N minutes" be worked out? | 20 seconds per item in stage 1 plus 2 minutes per later stage, rounded to 5 minutes; tune after the test |
| Q-46-3 | Should a cancelled review free the anchor at once for a new review? | Yes |
| Q-46-4 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |
| Q-46-5 | Tips: closed after the first completed review, or a user setting? | Closed after the first completed review; no setting |
| Q-46-6 | Should Myself save the user's full name or the word "Myself"? | The full name, so exports and coaches read clearly |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's screens (FR-46-21); report counts (FR-46-20); Continue card, start preview, already-open path, Cancel, finish screen, way back (FR-46-01 to 04, 14, 16, 18) | Baseline first; then the biggest dead ends, around the review |
| 2 | Stage progress, Show what's left, refused-Done handling, compact stage 1, Myself fills itself, save state, AI panel and tips collapsed, Skip this stage, stage 4 with no data, plain words, reassurance (FR-46-05 to 13, 15, 19) | Inside the stage, where most time is spent |
| 3 | Phone layout (FR-46-17); second usability test; UAT, Khmer, user guide, API, CHANGELOG (FR-46-21, 22) | Measure the change and close the release |

Data: migration V118 adds `CANCELLED` to the review status check and `refused_completions` (integer, default 0) on
`streamline_reviews`.

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
