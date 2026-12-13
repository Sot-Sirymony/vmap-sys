# BRD – Build my plan, step 3: goals that add up to the dream (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Build my plan, step 3 (Goals)** user experience |
| Version | 58.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-58-1) |
| Parent documents | BRD 11 (PB-FR-08 to PB-FR-11 suggestions and questions, PB-FR-19 to PB-FR-22 refine, lock, another option, arrange), BRD 31 (R-02 goal checks, R-04 goal after dream, R-07 approve suggestions, MAX_NEW_GOALS 5), [BRD 53](VMS_BRD_V53.0.0.md) (Approve / Edit / Remove, Approve all, existing plan folded, Things to fix), [BRD 56](VMS_BRD_V56.0.0.md) (dream clarity checks), [BRD 57](VMS_BRD_V57.0.0.md) (D-57-1: seven steps, Goals is step 3), BRD 9 (AI consent and allowance), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 58.0.0 | First draft. Looks closely at **step 3 of Build my plan**, where a clear dream becomes 2 to 5 goals: seeing the dream while choosing goals, writing a measure of done that works, fitting dates inside the dream, understanding AI suggestions (why each goal, what a stretch goal is), changing suggestions, ordering goals, checking that the goals together make the dream true, and removing safely. Builds on BRD 53 (approve and fold) and does not repeat it. It changes no plan rule level (R-02 Must for goal title, measure and date; R-04 Must for a goal after its dream; MAX_NEW_GOALS Should), no AI rule and no privacy rule | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has in step 3 of Build my plan: how easy it is to turn a dream
into a few goals, how efficient and enjoyable that feels, and whether the goals together will really make the dream
come true. Each requirement names the quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user know what a good goal looks like and what each control does? | E |
| **Efficient** | How quickly can they get to a set of approved goals, with or without AI? | F |
| **Pleasant** | Does working with suggestions feel like a helpful partner, with nothing lost by mistake? | P |
| **Useful** | Do the goals, done together, make the dream true, with measures and dates that hold up later? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `GoalsStage.tsx`, `parts.tsx` (`ItemCard`, `RefineBar`,
  `AnswerQuestion`, `Prompts`, `DateField`), `draftModel.ts` (`goalFromSuggestion`, `emptyGoal`, `removeGoal`,
  `isReplaceable`), the goal suggestion shape (`GoalDraft` in `AiDrafts.java`: title, description, successCriteria,
  targetDate, priority, **reason**), the goal checks in `PlanRuleService.java`, and the `Goal` entity (has `moonshot`,
  has **no** sequence field). Each problem in §3.1 points at what the step does today.
- **BRD 53, 56 and 57 are assumed built first.**
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-58-7).

Assumption A-01: most dreams need 2 to 5 goals; about half of users ask for suggestions; users often accept a suggested
goal's title but struggle to write or judge its measure of done.

---

## 2. Executive summary

Step 3 lists the dream's goals: those already in the plan (titles only, grey), and new ones as cards with title,
success criteria, target date and priority. With AI, **Suggest goals** and **Suggest a stretch goal** add suggestions,
which the user can lock, swap (**Another option**), refine as a set (Fewer, More, Smaller, Bolder, Earlier, Later),
arrange, remove, and must approve. The engine is capable. Using it is harder than it needs to be:

- **The dream is out of sight.** Goals are chosen without the dream's success line or date on screen, so users cannot
  check that a goal serves the dream or fits its date.
- **The AI's reasons are thrown away.** Each suggestion comes with "why this goal serves the dream" and a short
  description; the step shows neither (`reason` is not kept in the draft; `description` is kept but not shown).
- **"Stretch" is invisible.** A stretch goal is stored as such but looks like any other goal, and nothing explains
  what **Suggest a stretch goal** will do.
- **Measures of done are a blank box.** "Success criteria" is required, but any text passes; there is no example and no
  hint until a vague measure causes trouble later.
- **Dates conflict silently.** A goal dated after the dream is a Must fix (R-04), shown only at Dates or Check and add.
- **"Which must come first?" cannot be answered.** The prompt asks for order, and the draft can be rearranged, but goals
  have no order field, so the order is lost when the plan is added.
- **No check that the goals add up.** Nothing asks whether, with every goal done, the dream would be done.
- **Small rough edges**: removing a goal removes its new steps too, with no warning and no undo; the lock icon's
  meaning is hidden in its label; the refine bar's six chips do not say what they change; existing goals show titles
  only; the five-goal guidance appears only at Check and add; a 30-second spinner with no sense of progress.

V58 fixes these in three phases: **goals in view of the dream** (dream strip, good measures, dates that fit, goal
count), **suggestions you understand** (why, stretch, clear refine and keep, skeletons), then **goals that add up**
(order, coverage check, safe remove, existing goals, phone, close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Context | The dream's success line and target date are not on the step | E, U |
| P-02 | Suggestions | `reason` from the AI is dropped (`goalFromSuggestion` does not keep it); `description` is kept but not shown | E, U |
| P-03 | Suggestions | A stretch goal (`moonshot`) looks like any other; **Suggest a stretch goal** is not explained | E |
| P-04 | Measure | "Success criteria" label, helper "How you'll know this goal is done."; any text passes R-02; no example, no hint | U |
| P-05 | Date | No hint of the dream's date; a goal after the dream is found only at Dates or Check and add (R-04 Must) | E, P |
| P-06 | Count | Five or fewer new goals is advised (R-02 Should) only at Check and add | E |
| P-07 | Order | Prompt "Which must come first?"; arrange menu moves goals in the draft; `Goal` has no sequence field, so order is not saved | U |
| P-08 | Coverage | Nothing checks that the goals together would make the dream true | U |
| P-09 | Remove | The bin removes the goal and its new steps and tasks at once; no confirm, no undo | P |
| P-10 | Lock | A lock icon with "Keep {title} when refining" as its label only; its effect is unclear | E |
| P-11 | Refine | Six chips (Fewer, More, Smaller, Bolder, Earlier, Later), a note and Refine; nothing says which goals change or how | E |
| P-12 | Existing | Goals already in the plan show title only; no measure, date or step count | E |
| P-13 | Loading | Spinner and "This can take up to 30 seconds."; the page jumps when goals arrive | P |
| P-14 | Without AI | Three static prompts at the top; **Add a goal** gives an empty card | E |
| P-15 | Rating | A suggestion rating line under every request, between the question and the buttons | E |
| P-16 | Phone | Two-column date and priority; long cards; refine chips wrap | E |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Goals are measurable and fit the dream's date | Reviewer rating (KPI-01); Must fixes at Check and add (KPI-05) |
| OBJ-02 | Users understand and trust suggestions | Test question (KPI-02) |
| OBJ-03 | The goals together cover the dream | Test question and coverage check use (KPI-03) |
| OBJ-04 | Getting to approved goals is quick | Test time (KPI-04) |
| OBJ-05 | Goal order chosen here is kept in the plan | Database check (FR-58-11) |

---

## 4. Scope

### 4.1 In scope

- Step 3 of Build my plan (**Goals**): dream strip, goal cards (title, measure of done, date, priority), hints and
  checks, AI suggestions (why, description, stretch), refine and keep, another option, loading, the AI question, the
  goal count, goal order, the coverage check, remove with undo, existing goals, without AI, phone and accessibility,
  English and Khmer wording.
- Keeping `reason` in the draft; a goal order saved with the plan (FR-58-11).

### 4.2 Out of scope

Removed under step 2 of the method (see §7.6):

- Changing R-02, R-04 levels or MAX_NEW_GOALS.
- AI judging whether the goals cover the dream.
- Goal dependencies ("goal B waits for goal A").
- Editing goals already in the plan from this step (the vision map and record drawer do this).
- Approve / Edit / Remove buttons and Approve all (BRD 53 FR-53-08, unchanged).

Unchanged: suggestions are never saved without approval (R-07, AI-FR-04); add all or nothing with undo; AI session
limit; D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope and the goal order field | To be named (Q-58-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording, hints and examples | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V58 gives them |
| --- | --- | --- |
| **Writes own goals** | Turn the dream into a few clear goals without AI | Dream strip, a guided goal card with examples, measure and date hints |
| **Uses suggestions** | Pick good goals and know why | Why line, stretch label, clear refine and keep |
| **Ambitious** | Aim higher where it makes sense | Explained stretch goal |
| **Checker** | Be sure nothing is missing | Coverage check against the dream's success |
| **Adding to a plan** | Add one more goal to an existing plan | Existing goals with measure, date and steps; numbered order |

---

## 6. Current-state vs future-state journey

| Moment | Current state | Future state (V58) |
| --- | --- | --- |
| Arrive | Three prompts, then cards | A **dream strip** at the top (sticky on scroll): dream title, "Done when: {success}", "By {date}". Then "{n} goals · 2 to 5 usually work best" |
| A goal card | Goal, Success criteria, Target date, Priority | Numbered card (1, 2, 3…). Fields: **Goal** (a result, not an activity), **How you'll know it's done**, **By when**, Priority. Hints show under a field only when needed |
| Measure | Any text | Same clarity rule as BRD 56 (a number, a date or a test word); "Could be clearer" with the hint "Add a number or a clear test. *Example: 3 clients signed*" |
| Date | Any date | "By {dream date} at the latest" under the field; a later date shows at once "This is after your dream's date." with **Use {dream date}** and **Move the dream** (BRD 31 DC-FR-42) |
| Suggestion | Title and fields only | Adds a **Why this goal** line (the AI's reason, read-only) and the description under the title; a **Stretch** chip with "A bolder goal that would make the dream bigger" |
| Suggest buttons | Suggest goals / Suggest a stretch goal | **Suggest goals** (main) and **Suggest a stretch goal** with one line each saying what they add; skeleton cards while waiting; "Usually under 30 seconds" |
| Keep and swap | Lock icon; Another option | **Keep** as a labelled toggle ("Kept: refining won't change this"); **Another option** unchanged |
| Refine | Six chips, note, Refine | **Change suggestions** menu: Fewer goals, More goals, Smaller goals, Bolder goals, Sooner dates, Later dates, each with one line; "Changes {n} suggestions you have not edited or kept"; optional note |
| Order | Arrange menu; not saved | Numbered cards with **Move up / Move down**; the order is saved with the plan and used on the vision map and Plan checklist |
| Coverage | Nothing | Under the goals: "If all {n} goals are done, will this be true: '{success}'?" **Yes** / **Not yet**. Not yet: "What is still missing?" (a note kept for suggestions) with **Add a goal** and, with AI, **Suggest a goal for this** |
| Remove | Bin, instant | Bin → "Removed {goal}{and its {n} new steps}. **Undo**" (10 seconds) |
| Existing | Grey titles | Folded "Already in your plan ({n})" (BRD 53) now shows each goal's measure, date and step count, with **Add steps** (opens Steps on that goal) |
| Without AI | Prompts and an empty card | **Add a goal** opens a card with the three method questions as field hints and a pattern: "{result} by {date}"; an example per language |
| Rating | Always shown | Shown once after the user approves or edits suggestions from a request, folded to "Rate these suggestions" |

---

## 7. Business requirements

The five-step method is applied to the step 3 UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-58-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-58-02 | No change alters R-02, R-04, R-07 levels, MAX_NEW_GOALS, AI rules or D-23-3 | Product owner | Trust |
| BR-58-03 | Step 3 is tested with five users before changes ship, and again after | Design reviewer | Measure first |
| BR-58-04 | Every prompt on the step can be answered on the step (order, coverage) | Planner | P-07, P-08 |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-58-05 | Remove the static prompts at the top; they become field hints | Design reviewer | P-14 |
| BR-58-06 | Remove the always-visible rating line | Design reviewer | P-15 |
| BR-58-07 | Remove the unlabelled lock icon | Design reviewer | P-10 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-58-08 | The dream stays in view while choosing goals | Planner | P-01 |
| BR-58-09 | Refine choices say what they do and to which goals | Planner | P-11 |
| BR-58-10 | Problems with a goal's date or measure show on the goal, on this step | Planner | P-04, P-05 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-58-11 | A date after the dream is fixed in one tap | Planner | P-05 |
| BR-58-12 | Existing goals lead straight to adding steps | Planner | P-12 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-58-13 | The AI's reason is kept and shown with no extra request | Planner | P-02 |
| BR-58-14 | Goal order is saved with the plan | Planner | P-07 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| AI judges coverage | Costs allowance; the user's own Yes / Not yet is the honest check | Users often answer Yes wrongly (Q-58-5) |
| Goal dependencies | Steps already wait for steps; goal order is enough | Users ask for it |
| Weighting goals (percent of the dream) | Progress is the average of goals (CLAUDE.md rule 10); weights change the formula | – |
| Edit existing goals here | Existing items are shown, never changed, in the builder (PB rule) | – |
| A goal template library | Examples per field cover the need | Many users write the same goals |
| Make the coverage check required | The user decides; a hint, not a gate | – |

Kept, but **simplified**: six refine choices remain, renamed and explained.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-58-01 | **Dream strip**: at the top of step 3, sticky while scrolling the step: dream title, "Done when: {success definition}" (or "No success line yet · Add it" linking to step 1), "By {target date}" (or "No date yet"). Collapses to one line on a phone | E, U | 8 | Must |
| FR-58-02 | **Goal count**: "{n} goals · 2 to 5 usually work best" above the cards; above five new goals: "More than five can spread you thin. Merge or remove some?" (R-02 TOO_MANY_GOALS text, Should, unchanged) | E | 10 | Must |
| FR-58-03 | **Field names and hints**: Goal (hint "A result, not an activity. *Example: Land my first two paying clients*"), **How you'll know it's done** (renamed from Success criteria; hint "A number, a date or a test someone could check"), **By when**, Priority. Hints show when the field is empty or unclear, and on focus | E | 10 | Must |
| FR-58-04 | **Measure check**: the BRD 56 clarity rule for measures (a number, a date, or a test word) runs on each goal's measure; unclear shows "Could be clearer" with the hint and an example. It is a hint only; R-02 still checks presence (Must) as today | U | 10 | Must |
| FR-58-05 | **Date fit**: "By {dream date} at the latest" under By when; a date after the dream's shows at once "This is after your dream's date." with **Use {dream date}** and **Move the dream to {date}** (DC-FR-42, unchanged). This is the R-04 Must item shown early on its own step (allowed by BRD 53 FR-53-06, since the user is on the step) | E, F | 10, 11 | Must |
| FR-58-06 | **Why this goal**: suggested goals keep the AI's `reason` in the draft (new optional field on `DraftGoal`) and show it under the title as "Why this goal: {reason}", read-only; the `description` shows under it, editable under **More** | E, U | 13 | Must |
| FR-58-07 | **Stretch goals**: a goal with `moonshot` shows a **Stretch** chip; **Suggest a stretch goal** has the line "A bolder goal that would make the dream bigger. Keep it only if it excites you." | E | 8 | Must |
| FR-58-08 | **Keep**: the lock becomes a labelled toggle **Keep** / **Kept** with "Refining won't change this goal." when on; edited goals show "Edited: refining won't change this" (as today, now said) | E | 7 | Must |
| FR-58-09 | **Change suggestions**: a menu replaces the chip bar, with six choices and one line each (Fewer goals: "Combine into fewer, bigger goals"; More goals: "Break into more, smaller goals"; Smaller goals: "Easier to reach"; Bolder goals: "More ambitious"; Sooner dates; Later dates), a heading "Changes {n} suggestions you have not edited or kept" and an optional note. Disabled with the reason when none can change | E | 9 | Must |
| FR-58-10 | **Waiting for suggestions**: skeleton goal cards where suggestions will appear, "Usually under 30 seconds", and **Cancel** (ends the wait; a late answer is ignored and not charged twice). Cards appear without moving the user's focus | P | – | Must |
| FR-58-11 | **Goal order**: cards are numbered; Move up / Move down (existing arrange actions) set the order. A new nullable `sequence_number` on goals (migration) is filled when the plan is added, after existing goals; the vision map tree and Plan checklist list goals by it, then by creation (Q-58-3) | U | 14 | Should |
| FR-58-12 | **Coverage check**: below the goals (when there is at least one goal and the dream has a success line): "If all {n} goals are done, will this be true: '{success}'?" **Yes** / **Not yet**. Not yet asks "What is still missing?" (optional note, kept as a clarification for suggestions) and offers **Add a goal** and, with AI, **Suggest a goal for this** (sends the note). The answer is kept in the draft; it never blocks | U | 4 | Must |
| FR-58-13 | **Remove with undo**: removing a new goal shows "Removed '{goal}'" plus "and its {n} new steps" when it has any, with **Undo** for 10 seconds that restores the goal, its steps and tasks and its place | P | – | Must |
| FR-58-14 | **Existing goals**: in BRD 53's folded "Already in your plan ({n})", each goal shows its measure, date, status and "{n} steps", with **Add steps** (opens Steps on that goal, BRD 53 FR-53-10) | E, F | 12 | Must |
| FR-58-15 | **Without AI**: **Add a goal** opens a card with focus on Goal and the hints of FR-58-03; the AI question area, refine and stretch are hidden; one line says "AI suggestions are off. Write your goals with the hints." | E | 5 | Must |
| FR-58-16 | **Rating**: the suggestion rating shows once per request, folded as "Rate these suggestions", after the user approves, edits or removes one of that request's goals | E | 6 | Should |
| FR-58-17 | **AI question**: the clarifying question (PB-FR-08) shows above the goal cards with **Answer and suggest** and **Suggest anyway** (unchanged), and names its effect: "Your answer is kept for later suggestions." | E | – | Must |
| FR-58-18 | **API**: `reason` added to the stored draft goal (JSON content, no migration); `sequence_number` on goals (migration, nullable) written by add-plan in draft order; tree and checklist reads order by it. No change to suggestion, rule-check or undo contracts | – | 13, 14 | Must |
| FR-58-19 | **Phone (below 600 px)**: dream strip as one line that expands; one column per card; Change suggestions as a bottom sheet; Move up / down in the card menu; sticky Next (BRD 53) | E | 8 | Must |
| FR-58-20 | **Usability test**: `docs/UX_TEST_PLAN_STEP3.md`, five tasks (write two goals for a given dream without AI; get suggestions and say why one was suggested; make the suggestions smaller and keep one; fix a goal dated after the dream; check the goals cover the dream and add what is missing), five users before (phase 1) and after (phase 3); a reviewer rates each goal's measure | U | 3 | Must |
| FR-58-21 | Docs: `UAT_V58.md`, user guide (Build my plan, Goals), API (draft goal reason, goal sequence), CHANGELOG, `km-review-v58.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-58-01 | Performance | Step 3 with 10 existing and 8 new goals opens in under 500 ms; hints and date checks update in under 100 ms after typing stops |
| NFR-58-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Hints linked with `aria-describedby`; Keep is a toggle button with `aria-pressed`; new suggestions and Undo are announced without moving focus; skeletons are hidden from screen readers with a "Loading suggestions" status |
| NFR-58-03 | Trust | Rule levels unchanged; the server's rule check stays the gate at Check and add |
| NFR-58-04 | Privacy | The coverage note is sent to AI only with a suggestion request the user starts, under existing consent; admins never see plan data (D-23-3) |
| NFR-58-05 | Compatibility | Drafts without `reason` open as today; goals without `sequence_number` sort by creation |
| NFR-58-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-58-01 – Goals in view of the dream** (Writes own goals)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-58-01 | Dream with success "Run a 10 km race" by 1 Jun 2027 | I open step 3 | The dream strip shows the title, "Done when: Run a 10 km race" and "By 1 Jun 2027"; it stays visible as I scroll |
| AC-58-02 | A goal with measure "be fitter" | I leave the field | "Could be clearer" with the hint and an example |
| AC-58-03 | A goal dated 1 Sep 2027 | I leave the date | "This is after your dream's date." with Use 1 Jun 2027 and Move the dream; Use sets the date |
| AC-58-04 | Six new goals | I look above the cards | "6 goals" and the more-than-five line |

**US-58-02 – Suggestions I understand** (Uses suggestions)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-58-05 | I choose Suggest goals | While waiting | Skeleton cards, "Usually under 30 seconds", Cancel |
| AC-58-06 | Suggestions arrive | I read one | "Why this goal: …" under its title; its description under More |
| AC-58-07 | A stretch suggestion | I read it | A Stretch chip; the Suggest a stretch goal button explained what it adds |
| AC-58-08 | Four suggestions, one Kept, one edited | I open Change suggestions → Smaller goals | "Changes 2 suggestions you have not edited or kept"; only those two change |

**US-58-03 – Goals that add up** (Checker)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-58-09 | Three goals | I answer Not yet and write "nothing about training plan" | Add a goal and Suggest a goal for this are offered; the note is kept |
| AC-58-10 | I move goal 3 to first and add the plan | I open the vision map | Goals show in my order |
| AC-58-11 | A new goal with 4 new steps | I remove it | "Removed '…' and its 4 new steps. Undo"; Undo restores all, in place |

**US-58-04 – Adding to a plan** (Adding to a plan)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-58-12 | Two goals already in the plan | I open Already in your plan | Each shows measure, date, status, step count and Add steps |
| AC-58-13 | AI off | I choose Add a goal | A card with focus on Goal and its hints; no refine or stretch |
| AC-58-14 | A 360 px screen | I use step 3 | One column; dream strip one line; no sideways scroll |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-58-7).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test goals whose measure a reviewer rates checkable | Usability test | 80% of goals |
| KPI-02 | Test users who can say why a suggested goal was suggested | Usability test | 5 of 5 |
| KPI-03 | Test users who check coverage and act on a gap | Usability test | 4 of 5 |
| KPI-04 | Time to three approved goals with suggestions | Usability test | Under 4 minutes for 4 of 5 users |
| KPI-05 | GOAL_AFTER_DREAM and GOAL_NO_MEASURE items at Check and add per plan | Database counts (rule runs) | 50% fewer than the baseline |
| KPI-06 | System Usability Scale (SUS) for step 3 | Usability test | 80 or more |
| KPI-07 | V58 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users build goals as described in §1.2 |
| A-02 | The BRD 56 measure rule works for goal measures as for the dream's success line |
| A-03 | Adding a nullable `sequence_number` to goals does not affect progress or any rule |

### 12.2 Constraints

- Rule levels, approval and AI rules unchanged (BR-58-02).
- Existing goals are shown, never changed, in the builder.
- No book text in the interface; hints and examples are original.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 53 (approve, fold, Things to fix), BRD 56 (clarity rule), BRD 57 (step numbering) built |
| DEP-02 | Product owner decision on goal order (Q-58-3) before phase 3 |
| DEP-03 | Five test participants, a design reviewer and a goal reviewer, phases 1 and 3; Khmer reviewer |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | The sticky dream strip takes space on small screens | Medium | Low | One line on a phone, expands on tap |
| R-02 | Showing the AI's reason makes weak suggestions look convincing | Low | Medium | Labelled as AI; approval still required (R-07) |
| R-03 | Users answer Yes to coverage without thinking | Medium | Low | The question quotes their own success line |
| R-04 | Goal order differs from what other pages show | Low | Low | All lists use the same order (FR-58-11); existing goals keep creation order |
| R-05 | Cancel during suggestions still uses an AI request | Medium | Low | Say so in the line: "Cancelling still counts the request" (Q-58-6) |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-58-1 | Who is the named product owner? | Needed before sign-off |
| Q-58-2 | Rename "Success criteria" to "How you'll know it's done" everywhere (goal form, drawer, exports)? | Yes in the interface; Excel column name unchanged |
| Q-58-3 | Add a goal order (`sequence_number`) used by the vision map and checklist? | Yes, nullable, Should |
| Q-58-4 | Show the coverage check when the dream has no success line? | No; show "Add your dream's success line to check this" |
| Q-58-5 | Should AI ever judge coverage? | Not in V58 |
| Q-58-6 | Does a cancelled suggestion count against the AI allowance? | Yes if the request reached the AI; say so |
| Q-58-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's step 3 (FR-58-20); dream strip, goal count, field names and hints, measure check, date fit (FR-58-01 to 05); without AI (FR-58-15) | Baseline, then goals in view of the dream |
| 2 | Why this goal, stretch, Keep, Change suggestions, waiting, rating, AI question (FR-58-06 to 10, 16, 17); draft `reason` (FR-58-18, part) | Suggestions you understand |
| 3 | Goal order with migration (FR-58-11, after Q-58-3); coverage check, remove with undo, existing goals (FR-58-12 to 14); phone (FR-58-19); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-58-20, 21) | Goals that add up, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
