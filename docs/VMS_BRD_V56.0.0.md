# BRD – Build my plan, stage 1: a dream clear enough to plan (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Build my plan, first stage (clarity)** user experience |
| Version | 56.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-56-1) |
| Parent documents | [BRD 53](VMS_BRD_V53.0.0.md) (Build my plan UX: six stages, stage 1 **Your dream**, Things to fix, no early errors), BRD 11 (PB-FR-08 to PB-FR-10: clarify questions, answers kept in the draft, save to dream only when ticked), BRD 31 (rule R-02, DC-FR-18 edit the dream in the guide, restatement from the participant's words only), BRD 34 (inner blockers panel), BRD 9 (AI consent and allowance), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 56.0.0 | First draft. BRD 53 set the shape of the whole builder. V56 looks closely at its **first stage**, where a dream becomes clear enough to plan: what "clear" means, how the user sees and improves each part of the dream, how AI questions and answers flow into the dream, what happens without AI, and how the stage ends. Everything later in the plan (goals, steps, dates) is built on this stage. It changes no plan rule (R-02 stays a Should for the dream), no AI rule and no privacy rule | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has in the first stage of Build my plan: how easy it is to say
clearly what they want, how efficient and pleasant that feels, and whether they leave with a dream that the next stages
can really plan from. Each requirement names the quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user know what a clear dream needs, and what is still unclear in theirs? | E |
| **Efficient** | How quickly can they fix each part, with or without AI, without leaving the stage? | F |
| **Pleasant** | Does it feel like a kind coach, not an exam; is nothing typed ever lost? | P |
| **Useful** | Is the dream, when they move on, specific, meaningful, measurable and dated? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `ClarifyStage.tsx`, `missingDreamParts` in `draftModel.ts`, the
  clarify answer shape (`ClarifyDraft`: done, question, field) in `AiDrafts.java`, and the dream checks of R-02 in
  `PlanRuleService.java` (DREAM_NO_WHY, DREAM_NO_SUCCESS, DREAM_NO_DATE, DREAM_NO_PRIORITY, all Should). Each problem
  in §3.1 points at what the stage does today.
- **BRD 53 is assumed built first** (stage name **Your dream**, inner blockers as a panel at its end, Things to fix,
  safe saving). V56 does not repeat it.
- **The method** (CLAUDE.md, "When the user enters a dream"): what exactly, why it matters, what success looks like,
  target date, which area. V56 uses these five, in original wording.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-56-7).

Assumption A-01: most users arrive with a dream that has a title and some of why, success and date, often short or
vague ("Get fit", "yes", "be happy"). About half use AI.

---

## 2. Executive summary

The first stage of Build my plan shows the dream (title, why it matters, what success looks like, target date),
says which parts are missing, offers an **Edit the dream here** form, and, with AI, asks up to three questions one at a
time. It is the base of the whole plan, and today it is weaker than it looks:

- **"Clear" means "not empty".** The stage checks only that why, success and date are filled. "Get fit" with why "yes"
  and success "fit" gets the green message "You are ready to plan." Nothing helps the user make a part **better**.
- **Two modes, and a way out.** The dream is shown read-only; editing opens a separate form; the missing-parts notice
  links to the dream page, which leaves the builder. Edits in the form are lost if the user presses Next before saving.
- **Answers do not reach the dream.** An AI question about why the dream matters is answered, but the answer goes into
  the draft only, unless a box "Also save this to my dream" (off by default) is ticked. The dream then still says
  "Why it matters: Not written yet" and the missing notice stays.
- **"Stop asking" says the dream is clear.** Pressing **Stop asking** shows "Your dream is clear enough to plan.",
  which is not what happened.
- **No restatement.** BRD 31 lets the Dream Coach restate a dream in one sentence from the user's own words; the
  builder never offers it.
- **Small rough edges**: answers cannot be edited or removed (yet they shape every later suggestion); the vision area
  and dream type are not shown; without AI, the only help is a static list of four questions at the bottom; nothing
  notices a target date in the past; the dream's own checks (R-02) appear only at **Check and add**, six stages later.

V56 fixes these in three phases: **one clear dream card** (inline fields, clarity checks), **questions that fill the
dream** (AI and non-AI), then **a clear finish** (restatement, honest end, phone, accessibility, close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Clarity check | `missingDreamParts` checks only that why, success and date are present; any text passes | U |
| P-02 | Clarity check | No guidance on what makes each part good (specific what, a real reason, a measurable result, a realistic date) | E, U |
| P-03 | Dream view | Read-only display; a separate **Edit the dream here** form switches the whole area into edit mode | F |
| P-04 | Dream view | Unsaved edits in that form are lost on Next, Back or a stage click, with no warning | P |
| P-05 | Missing notice | "Still missing: …" with **Open the dream page**, which leaves the builder | F |
| P-06 | AI questions | Answers are kept in the draft; they reach the dream only if **Also save this to my dream** (off by default) is ticked; a question without a field never reaches the dream | E, U |
| P-07 | AI questions | Nothing starts until the user presses **Ask me questions first**; nothing says what the questions are for or that they use the AI allowance | E |
| P-08 | AI questions | **Stop asking** shows "Your dream is clear enough to plan." | E, P |
| P-09 | Answers | "Your answers" list cannot be edited or removed, yet it feeds every later suggestion | P, U |
| P-10 | Restatement | No one-sentence restatement of the dream (BRD 31 offers it in the Dream Coach) | U |
| P-11 | Context | The vision area and the dream type (short-term, long-term, lifetime) are not shown or changeable here | E |
| P-12 | Without AI | "Questions to think about": four static questions at the bottom, not linked to any field | E, F |
| P-13 | Date | No hint when the target date is in the past or today | U |
| P-14 | Rules | The dream's R-02 checks (why, success, date, priority) appear only at Check and add | E |
| P-15 | Messages | Two success messages can show at once ("You are ready to plan." and "Your dream is clear enough to plan.") | E |
| P-16 | Phone | Two-column date and priority; the long view, the form and the questions stack into one long scroll | E |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Users leave stage 1 with a dream that is specific, meaningful, measurable and dated | Reviewer rating of test dreams (KPI-01) |
| OBJ-02 | Users know what is still unclear and fix it without leaving the stage | Test task (KPI-02) |
| OBJ-03 | Stage 1 takes a few minutes, not a long form | Test time (KPI-03) |
| OBJ-04 | Answers given to questions are never "lost" from the dream | Test question (KPI-04) |
| OBJ-05 | Goal suggestions improve because the dream is clearer | Goals approved without edits (KPI-06) |

---

## 4. Scope

### 4.1 In scope

- Stage 1 of Build my plan (**Your dream**, BRD 53): the dream card, inline editing of the dream's fields, clarity
  checks and hints, AI questions and answers, the non-AI guide, the restatement, the stage's end, phone and
  accessibility, English and Khmer wording.
- A rule-based dream clarity check on the server, shared with R-02 so stage 1 and Check and add agree.

### 4.2 Out of scope

Removed under step 2 (see §7.6):

- Making R-02's dream checks Must (they stay Should: a user may plan a dream that is not fully clear).
- AI grading of the dream's wording.
- Choosing or creating a vision area from scratch here (picking an existing area is in scope; the Vision Areas page
  creates them).
- Writing the dream for the user (AI may restate only from the user's own words, BRD 31).
- The inner blockers panel (BRD 53 FR-53-07, unchanged).

Unchanged: dream edits save to the dream directly (DC-FR-18), as today; the AI session limit and consent; answers kept
in the draft for later suggestions (PB-FR-09); D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope and the clarity checks | To be named (Q-56-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording, examples and hints | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V56 gives them |
| --- | --- | --- |
| **Vague dreamer** ("Get fit") | Turn a feeling into something plannable | Per-part hints with examples; questions that fill the dream |
| **Already clear** | Confirm and move on fast | All four parts "Clear" at a glance; **Looks good, plan it** |
| **AI-assisted** | Let questions do the work, keep their own words | Answers land in the right field; a restatement to use or ignore |
| **No AI** | Get the same help without AI | A guided question per part, with an example, in place |
| **Coach** | Unchanged | Sees only what participants share (D-6) |

---

## 6. Current-state vs future-state journey

| Moment | Current state | Future state (V56) |
| --- | --- | --- |
| Arrive | Title, three fields read-only, Edit button, missing notice, optional AI button, static questions | One **dream card**: area and type line ("Health · Long-term · High"), then five parts in the method's order: **What you want** (title), **Why it matters**, **What success looks like**, **When** (target date), **Priority**. Each part is a field that can be edited in place, with its state: **Clear**, **Could be clearer** or **Missing** |
| See what is unclear | "Still missing: Why it matters" | A line at the top: "{n} of 4 parts clear." Each unclear part shows one short hint and an example, e.g. Success: "Say how you will know. A number or a clear test helps. *Example: run 5 km without stopping*" |
| Edit | Separate form; lost on Next | Inline: tap a part, type, it saves when you leave the field (with "Saved" and Undo); Next with an unsaved field saves it first |
| Questions (AI) | **Ask me questions first** | **Help me make it clearer** (one line: "Up to 3 short questions. Uses your AI allowance."). Each question names the part it is about; the answer box sits under that part; **Use as {part}** is on when the part is empty or unclear, off when it is clear. A question with no part is kept as a note for later suggestions |
| Questions (no AI) | Static list at the bottom | Each unclear part offers **Answer a question**: one question from the method, in place, whose answer fills that part |
| Answers | Read-only list | **Your notes for the plan** (folded): each answer with **Edit** and **Remove**; "These shape your goal suggestions." |
| Restatement | Not offered | After the questions, or on request (AI on): "Your dream in one sentence: …" from your words only, with **Use as my dream title** and **Keep mine** |
| Date | Any date | "That date has passed." for a past date; "In {n} months" under a set date |
| Stop | **Stop asking** → "clear enough" | **That's enough questions** → "OK. {n} parts could still be clearer; you can plan anyway." |
| Finish | Two success messages, Go to goals | One end line: all clear → "Your dream is clear. Next: goals." with **Next**; otherwise **Plan anyway** and **Keep improving**. Moving on is never blocked (R-02 stays Should) |

---

## 7. Business requirements

The five-step method is applied to the stage 1 UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-56-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-56-02 | No change alters R-02's levels, the AI rules (restate only from the user's words, consent, allowance) or D-23-3 | Product owner | Trust |
| BR-56-03 | Stage 1 is tested with five users before changes ship, and again after | Design reviewer | Measure first |
| BR-56-04 | A clarity check is a hint, never a gate: the user may always move on | Product owner | The plan is the user's |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-56-05 | Remove the separate edit mode and the link to the dream page from the stage | Design reviewer | P-03, P-05 |
| BR-56-06 | Remove the static "Questions to think about" list; its questions move to their parts | Design reviewer | P-12 |
| BR-56-07 | Remove the "clear enough" message after Stop asking | Planner | P-08 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-56-08 | One dream card with five parts, each with one state and one hint | Planner | P-01, P-02 |
| BR-56-09 | One end line for the stage | Design reviewer | P-15 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-56-10 | An answer goes into the part it is about, in one tap | Planner | P-06 |
| BR-56-11 | A clear dream is confirmed in one tap | Planner | Already-clear persona |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-56-12 | Clarity states are computed by one server check, also used by R-02, so stage 1 and Check and add never disagree | Product owner | P-14 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Block moving on until the dream is clear | The plan is the user's (BR-56-04); R-02 is Should | – |
| AI scores the dream's wording | Costs allowance on every keystroke; rule-based hints are explainable | Rule hints miss common vague dreams (Q-56-4) |
| AI writes why or success for the user | Breaks "only the user's words" (BRD 31) | – |
| A long wizard, one screen per part | Five short parts fit one card; a wizard slows the already-clear user | Test users get lost on one card |
| SMART letters shown on screen | Jargon; the hints say the same in plain words | – |
| Create a new vision area here | The Vision Areas page does it; picking is enough | Users often need a new area mid-plan |

Kept, but **simplified**: clarity checks are four plain rules (§8 FR-56-03), not a score.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-56-01 | **Dream card**: a context line (vision area · dream type · priority, each changeable from a small menu; area from the user's existing areas) and five parts in this order: What you want (title), Why it matters, What success looks like, When (target date), Priority. Each part shows its label, its value (or "Not written yet"), its state and, when not clear, one hint | E | 8 | Must |
| FR-56-02 | **Inline editing**: a part becomes a field on tap or Enter; it saves to the dream when focus leaves it or on Enter (single-line parts), with "Saved" and **Undo** (restores the earlier value) for 10 seconds. Next, Back, a stage click or leaving the page with a changed field saves it first; a failed save keeps the text and shows **Try again** under the part | F, P | 5 | Must |
| FR-56-03 | **Clarity checks** (rule-based, on the server, no AI): **What you want**: at least 3 words and not only a general word (a short list of vague words per language, e.g. "happy", "better", "success", "rich", Q-56-4) → else Could be clearer; **Why it matters**: at least 8 words → else Could be clearer; **What success looks like**: contains a number, a date, or a test word from a short list ("without", "every", "at least", "by", "pass", "finish") → else Could be clearer; **When**: a date after today → a past date or today is Could be clearer. Empty is Missing. Priority is Missing or Clear | U, E | 8, 12 | Must |
| FR-56-04 | **One check, two places**: the same server check returns the part states for stage 1 and feeds R-02 (dream parts). R-02 gains Should items DREAM_VAGUE_TITLE, DREAM_SHORT_WHY, DREAM_SUCCESS_NOT_MEASURABLE and DREAM_DATE_PASSED with the same hint texts. Their level stays Should | E | 12 | Must |
| FR-56-05 | **Hints and examples**: each part has one plain hint and one example, in original wording, shown under the part only when it is not clear; examples come from a short list per part and language, never from other users' data | E | 8 | Must |
| FR-56-06 | **Clarity line**: "{n} of 4 parts clear" (What you want, Why it matters, What success looks like, When) at the top of the card, announced when it changes; it feeds BRD 53's stage mark (Done when 4 of 4 or the user chose Plan anyway) | E | 8 | Must |
| FR-56-07 | **Help me make it clearer** (AI on): a button with the line "Up to 3 short questions. Uses your AI allowance." The AI asks about the most important unclear part first (the clarify request sends the part states). Each question shows **under the part it is about** with its answer box; questions without a part show under the card | E, F | 10 | Must |
| FR-56-08 | **Answers fill the dream**: under each answer box, **Use as {part}** is ticked by default when that part is Missing or Could be clearer, unticked when it is Clear. With it ticked, the answer replaces the part's value (with Undo) and is kept as a note; without, it is kept as a note only. A When answer uses a date picker. (PB-FR-10's tick-to-save stays, with a better default) | U, F | 10 | Must |
| FR-56-09 | **Your notes for the plan**: the kept answers, folded, each with **Edit** and **Remove**, under "These shape your goal suggestions." Edited or removed notes are used from the next suggestion on | P, U | 10 | Must |
| FR-56-10 | **Without AI** (or AI allowance used up): each unclear part offers **Answer a question**, opening one method question in place (What you want: "What exactly do you want to have, do or be?"; Why: "Why does this matter to you, and to whom?"; Success: "How will you know you have done it? What could you count or show?"; When: "By when do you want to achieve it?"). The answer fills the part (with Undo) | E, F | 6 | Must |
| FR-56-11 | **Restatement** (AI on): after the questions, or from **Say it in one sentence**, the AI restates the dream in one sentence from the user's title, parts and notes only (BRD 31 rule); shown with **Use as my dream title** (with Undo) and **Keep mine**. It uses the Dream Coach's instructions (`DreamCoachIntakeService`: keep the user's meaning and words; add no places, numbers or facts); nothing changes until the user chooses Use. Whether to add a server check that the sentence adds no new numbers or dates is Q-56-8 | U | 11 | Should |
| FR-56-12 | **That's enough questions**: replaces Stop asking; ends the questions and says "OK. {n} parts could still be clearer; you can plan anyway." (or "Your dream is clear." when all are) | E, P | 7 | Must |
| FR-56-13 | **Stage end**: one line at the end of the card. All four clear: "Your dream is clear. Next: goals." with **Next**. Otherwise: "{n} parts could be clearer." with **Keep improving** (focuses the first unclear part) and **Plan anyway** (moves to Goals and records the choice for the stage mark). Never both success messages | E | 9, 11 | Must |
| FR-56-14 | **Already clear**: when all four parts are clear on arrival, the card opens with "Your dream is clear." and **Looks good, plan it** as the main action; editing stays one tap away | F | 11 | Must |
| FR-56-15 | **Date help**: under When, "In {n} months" (or weeks) for a future date, "That date has passed." for a past one; for a dream type Short-term with a date more than 12 months away, the hint "Short-term dreams are usually within a year. Change the type or the date?" | U | 8 | Should |
| FR-56-16 | **From the Dream Coach**: a dream saved by the Dream Coach (which starts the builder at Goals) shows its stage 1 mark from the same checks, so the user sees at a glance if anything is unclear | E | 12 | Must |
| FR-56-17 | **API**: `GET /api/dreams/{id}/clarity` returns the part states and hint keys; the clarify AI request accepts the part states; R-02 uses the same check (FR-56-04). No change to the dream's fields | – | 12 | Must |
| FR-56-18 | **Phone (below 600 px)**: one column; the context line wraps into chips; each part full width; the question and its answer box under the part; Next and Plan anyway stay visible at the bottom (BRD 53 FR-53-21) | E | 8 | Must |
| FR-56-19 | **Usability test**: `docs/UX_TEST_PLAN_STAGE1.md`, five tasks (make "Get fit" clear enough to plan, with AI; the same without AI; fix a past date; correct an answer you gave; confirm an already clear dream), five users before (phase 1) and after (phase 3); a reviewer rates each resulting dream on the four parts | U | 3 | Must |
| FR-56-20 | Docs: `UAT_V56.md`, user guide (Build my plan, Your dream), API (clarity), CHANGELOG, `km-review-v56.csv` (hints, examples, vague-word list) | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-56-01 | Performance | The clarity check answers in under 150 ms and runs after each saved part; the stage is usable before AI answers |
| NFR-56-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Part states are text, not colour alone; each hint is linked to its field (`aria-describedby`); "Saved", Undo and the clarity line are announced; questions move focus to their answer box |
| NFR-56-03 | Language | Clarity rules work in Khmer: word counts use Khmer word segmentation or, where unavailable, a character threshold agreed with the Khmer reviewer (Q-56-5); vague-word and test-word lists exist in both languages |
| NFR-56-04 | Privacy | Clarity checks run on the server without AI; AI is used only when the user asks, with consent and allowance as today; examples never come from other users; admins never see plan data (D-23-3) |
| NFR-56-05 | Security | The clarity endpoint is user-scoped (404 otherwise) and in the access sweep |
| NFR-56-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-56-01 – See what is unclear** (Vague dreamer)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-56-01 | Dream "Get fit", why "yes", success empty, no date | I open stage 1 | "0 of 4 parts clear"; What you want and Why Could be clearer, Success and When Missing, each with a hint and example |
| AC-56-02 | That dream | I go straight to Check and add | R-02 shows the same four items as Should, with the same hints |
| AC-56-03 | Success "Run 5 km without stopping" | I leave the field | It saves with Undo; Success becomes Clear; the line says one more part clear |

**US-56-02 – Questions that fill the dream** (AI-assisted)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-56-04 | AI on, Why unclear | I choose Help me make it clearer | The first question shows under Why it matters, with Use as Why it matters ticked |
| AC-56-05 | I answer and submit | – | Why it matters holds my answer (Undo offered); it is also in Your notes for the plan |
| AC-56-06 | A note | I edit it in Your notes | The next goal suggestion uses the edited note |
| AC-56-07 | Two questions answered | I choose That's enough questions | "OK. 1 part could still be clearer; you can plan anyway." No "clear enough" message |
| AC-56-08 | Questions done | I choose Say it in one sentence | The sentence is shown; my title changes only when I choose Use as my dream title, with Undo |

**US-56-03 – Without AI** (No AI)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-56-09 | AI off, Success missing | I choose Answer a question on Success | The method question shows in place; my answer fills Success |
| AC-56-10 | AI allowance used up | I open stage 1 | The same non-AI questions are offered; a line says AI questions are used up for this draft |

**US-56-04 – Move on with confidence** (All)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-56-11 | All four parts clear on arrival | I open stage 1 | "Your dream is clear." with Looks good, plan it |
| AC-56-12 | Two parts unclear | I choose Plan anyway | Goals opens; stage 1's mark is Done (planned anyway); R-02 still lists the two Should items |
| AC-56-13 | Target date last month | I look at When | "That date has passed." and Could be clearer |
| AC-56-14 | I type in Why and press Next | – | The text is saved before Goals opens |
| AC-56-15 | Khmer is the language | I open stage 1 | Labels, hints, examples and states are in Khmer; the checks work on Khmer text |
| AC-56-16 | A 360 px screen | I edit parts and answer a question | One column; no sideways scroll; Next stays visible |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no dream text, D-23-3). Targets
are proposals (Q-56-7).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test dreams rated clear on all four parts by the reviewer | Usability test | 4 of 5 (with or without AI) |
| KPI-02 | Test users who can say which part of their dream is unclear and fix it without leaving the stage | Usability test | 5 of 5 |
| KPI-03 | Time on stage 1 for a vague dream | Usability test | Under 5 minutes for 4 of 5 users |
| KPI-04 | Test users who say their answers are in the dream | Usability test | 5 of 5 |
| KPI-05 | Dreams with all four parts clear when the plan is added | Database counts (states only) | Double the baseline after 8 weeks |
| KPI-06 | Suggested goals approved without edits | Database counts | 20% more than the baseline |
| KPI-07 | V56 UAT cases with a recorded result; Khmer strings and word lists reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Dreams arrive as described in §1.2 |
| A-02 | Simple rules (word counts, word lists, a number or date) catch most vague parts well enough to be useful hints |
| A-03 | BRD 53 is built (stage 1 named Your dream, stage marks, safe saving) |

### 12.2 Constraints

- R-02 dream items stay Should; moving on is never blocked (BR-56-04).
- AI restates only from the user's words; never writes why or success for them.
- No book text in the interface; hints and examples are original.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 53 built; BRD 31 rule service and restatement check (built) |
| DEP-02 | Khmer reviewer for word lists, thresholds, hints and examples |
| DEP-03 | Five test participants, a design reviewer and a dream reviewer, phases 1 and 3 |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Rules mark a good part as "could be clearer" (false alarms) | Medium | Medium | Hint wording is gentle; never blocks; word lists reviewed after the phase 1 test |
| R-02 | Rules pass a vague part (e.g. a number with no meaning) | Medium | Low | Hints, not grades; AI questions remain for depth |
| R-03 | Answers overwrite a part the user liked | Low | Medium | Use as is off for clear parts; Undo on every fill |
| R-04 | Khmer word counting is unreliable | Medium | Medium | Character threshold fallback (NFR-56-03, Q-56-5) |
| R-05 | More R-02 Should items feel like nagging at Check and add | Low | Low | Same items the user already saw in stage 1, accepted once with Plan anyway |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-56-1 | Who is the named product owner? | Needed before sign-off |
| Q-56-2 | Should Plan anyway count as Done for the stage mark (BRD 53 FR-53-02)? | Yes, labelled "Done (planned anyway)" |
| Q-56-3 | Should the answer box default (Use as {part}) be on for empty and unclear parts? | Yes |
| Q-56-4 | Which vague words and test words go in the lists, in English and Khmer? | Start with about 20 each; review after phase 1 |
| Q-56-5 | How are words counted in Khmer? | Segmentation where available, else a character threshold set by the Khmer reviewer |
| Q-56-6 | Should the new R-02 items also show on the Plan checklist's Dream statement row (BRD 54)? | Yes, as the row's detail, from the same check |
| Q-56-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |
| Q-56-8 | Should the server reject a restatement that contains a number or date not in the user's words? | Yes, a simple check; the Dream Coach relies on instructions only today |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's stage 1 (FR-56-19); dream card, inline editing, clarity checks, one check for R-02, hints, clarity line (FR-56-01 to 06); clarity endpoint (FR-56-17) | Baseline, then show what is unclear |
| 2 | Help me make it clearer, answers fill the dream, notes, without AI, That's enough questions (FR-56-07 to 10, 12) | Questions that fill the dream |
| 3 | Restatement, stage end, already clear, date help, from the Dream Coach (FR-56-11, 13 to 16); phone (FR-56-18); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-56-19, 20) | A clear finish, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
