# BRD – Assessment: an honest look at what holds you back, and one thing to do about it (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Assessment page** user experience |
| Version | 65.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-65-1) |
| Parent documents | BRD 8 (FR-71 six-chain self-assessment, retake, progress from baseline), BRD 15 (AH-FR-01 page assistant, AH-FR-23 statement explanations, AH-FR-24 the assistant never suggests a score, AH-FR-26/27 Practise this week, AH-FR-28 retake after a module, AH-FR-29 What changed), BRD 17 (D-17-3, BL-FR-30 to 34: six current chains, retired chains, fear journal link), BRD 34 and BRD 36 (D-36-2 My inner blockers on this page; D-34-11/12 private, no AI), [BRD 56](VMS_BRD_V56.0.0.md) (dream clarity), [BRD 55](VMS_BRD_V55.0.0.md) (Today habits and Focus), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 65.0.0 | First draft. Looks closely at the **Assessment** page, where the user rates six statements from 1 to 5 to see how much six common barriers hold them back, sees their result against their baseline, and gets a practice for the week. Covers first take and retake, how the scale and the result read, explanations with and without AI, practices, the fear journal link, history, My inner blockers on this page, and phone use. It keeps the six chains, their statements, and the rule that the score is the user's own judgement. It proposes four decisions: results read as "how much it holds you back" (D-65-1); a plain result without AI (D-65-2); the retake waits behind a button when the last take is recent (D-65-3); an optional private note per take (D-65-4) | BA |

### 1.1 What "user experience" means here

User experience (UX) on the Assessment page is the whole experience a person has while looking honestly at
themselves: how easy the six statements and the 1 to 5 scale are to answer, how quickly they reach a result that
means something, how safe and kind the page feels when scores are low, and whether the result leads to something
they actually do. Each requirement names the quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user understand each statement, the scale, and what their result says? | E |
| **Efficient** | Can they take it in about three minutes and reach one action right after? | F |
| **Pleasant** | Does it feel private, kind and encouraging, never like a grade? | P |
| **Useful** | Does the result lead to a practice, a habit or a plan change, and show change over time? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026) of these files:
  - `AssessmentPage.tsx`, which shows, in order:
    1. two retake notices
    2. Your results (a table of Barrier, Baseline, Latest, and a % since the baseline)
    3. the fear journal link
    4. `AssessmentExplainCard` (AI)
    5. `PracticeCard`
    6. `WhatChangedCard` (AI)
    7. `MyInnerBlockersCard`
    8. the take form at the bottom
  - `AssessmentHelpers.tsx`: practices with and without AI, Do it now, and Add as a habit.
  - `utils/chains.ts`: the six chains, the statements, the retired chains, and the fear link at scores of 2 or less.
  - `utils/assessmentContent.ts`: the meaning plus low and high examples.
- **Coach view**: `CoachService` includes `ProgressMetricsService.metricsFor`, whose BO-03 metric is the assessment improvement %.
- **Assumption**: most users take the assessment once early on and rarely again. Phase 1 measures this (KPI-02).

---

## 2. Executive summary

The Assessment page already does several things well:
- The statements are short and original.
- Each has a plain explanation with two small stories, one of a low score and one of a high one.
- The assistant never suggests a score.
- A low score leads to a practice for the week, with or without AI.

The experience around them is harder than it should be:

- **The result reads backwards.** Each row is named after a barrier ("Fear of failure"), but it is scored on a
  positive statement ("I try things even when they might not work"). So **5 is good** and **1 is bad**. A table
  that says "Fear of failure: 5" reads as a lot of fear. The scale's meaning ("1 means this is rarely true for
  you…") is only in the form's subheader.
- **Numbers without words.** The result shows a baseline and a latest score, plus a percentage
  ("+12% since your baseline"). It never says which barriers hold the user back most right now, or what the
  numbers mean.
- **Meaning only with AI.** "What does my result mean?" and "What changed since last time?" each need AI and a
  click. With AI off, the user gets the table and nothing else.
- **The page is a stack of cards.** The two retake notices, the result, two AI cards, the practices, the inner
  blockers card, and the form all sit in one column. On a first visit, the form comes last, after the inner
  blockers card.
- **The form is always open.** It invites a retake the day after the first take, while the notices suggest
  waiting 4 or 12 weeks. Saving twice in one day silently replaces that day's take.
- **The scale has no anchors on the buttons.** The buttons are 1 2 3 4 5, and the label is far above them.
- **The history is only two points.** Only the baseline and the latest take show. The takes in between, and how
  each barrier moved, are hidden. A take saved by mistake can't be seen or removed.
- **Practices wait behind a button** ("What should I practise this week?"). Only fear and criticism scores link
  to anything else (the fear journal).
- **The page doesn't say who can see the answers.**

This BRD proposes:

1. **Results that read right** (D-65-1): each barrier shows "How much it holds you back: A lot / Some /
   A little", with the score beside it. The scale reads "1 Rarely true … 5 Almost always true" on the buttons.
2. **Your focus now**: the one or two barriers that hold the user back most, in plain words, with no AI needed
   (D-65-2). AI adds a personal explanation when it is on.
3. **One action each**: the practice shows at once, with Do it now and Add as a habit, plus a plan link where one
   fits (for example, Unclear vision opens the dream clarity check from BRD 56).
4. **A calm take flow**: one statement at a time on a phone, all six on a wide screen, a short private note
   (D-65-4), and "Saved. Here's what changed."
5. **Retake when it helps** (D-65-3): when the last take is recent, the form waits behind **Take it again**, with
   when it's best to retake.
6. **History**: every take, with a small line per barrier, and **Remove this take**.
7. **Privacy said plainly**: "Only you see your answers and notes. If you are in a cohort, your coach sees one number: how much your scores have improved since your first take." (This matches the code: a coach's participant view includes the progress metric BO-03, Assessment improvement %, from `ProgressMetricsService`, and no single answers.)

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Area | Problem | Quality |
| --- | --- | --- | --- |
| P-01 | Direction | Rows named after a barrier, scored on a positive statement: 5 is good, but "Fear of failure: 5" reads as lots of fear | E |
| P-02 | Scale | The meaning of 1 and 5 is in the form's subheader only; the buttons are bare numbers | E |
| P-03 | Result | Baseline and latest numbers and a % change; no words for what holds the user back most | E, U |
| P-04 | % | "+12% since your baseline" does not say of what, or for which barriers | E |
| P-05 | AI only | Explanation and What changed need AI and a click; with AI off there is only the table | U |
| P-06 | Layout | Seven blocks in one column; on a first visit the form is last, after My inner blockers | E |
| P-07 | Retake | The form is always open; the notices say 4 or 12 weeks; same-day saves replace silently | P |
| P-08 | Notices | Two similar retake notices with different rules; the 12-week one repeats the Strengths and Gaps button from the header | E |
| P-09 | History | Only baseline and latest; takes in between are hidden; a mistaken take cannot be removed | U |
| P-10 | Practice | Practices appear only after pressing a button | F |
| P-11 | Links | Only fear and criticism scores link elsewhere (fear journal); other barriers have no link to the plan | U |
| P-12 | Note | No place to write what is going on, so later results lack context | U |
| P-13 | After save | The form clears and the page reloads; nothing says what changed | P |
| P-14 | Privacy | The page does not say who can see the answers | P |
| P-15 | Retired | Rows for retired chains read "No longer measured (moved to step gaps)", jargon to a new user | E |
| P-16 | Phone | Six statements with explanations and toggle rows make a long form; the result table is cramped | E, F |

### 3.2 Business objectives

| ID | Objective | Measure |
| --- | --- | --- |
| OBJ-01 | Users read their result correctly | Test task "which barrier holds you back most?" (KPI-01) |
| OBJ-02 | Users retake when it helps | Users with a second take 4 to 16 weeks after the first (KPI-02) |
| OBJ-03 | The result leads to action | Practices started or habits added within a day of a take (KPI-03) |
| OBJ-04 | It feels safe and kind | Test rating (KPI-05) |

---

## 4. Scope

### 4.1 In scope

- The Assessment page: layout, take flow, scale, results, Your focus now, explanations, practices and links,
  history, retake timing, note, privacy line, retired chains, phone.
- Server:
  - a rule-based focus and plain-words summary for each take
  - an optional note on each take
  - removing a take
  - the take history in the existing summary response
- Usability tests, UAT, Khmer review, docs.

### 4.2 Out of scope

- The six chains and their statements (D-17-3): no change in wording or number.
- Strengths and Gaps, Work Style, Modules and Journal pages (links only).
- My inner blockers content (BRD 34): it stays on this page, private, never sent to AI.
- Coach access rules: unchanged; this BRD only says them on the page.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Stakeholder | Interest |
| --- | --- |
| Sponsor | Self-knowledge that leads to action |
| Product owner | Decisions D-65-1 to D-65-4 |
| Design reviewer | A kind page that is easy to read |
| Khmer reviewer | Statements and scale words that feel natural in Khmer |
| Developer | Old takes still read correctly |

### 5.2 Personas

| Persona | Situation | Needs |
| --- | --- | --- |
| **Sokha, first take** | New to the app; unsure what "chains" are | Clear statements, a scale she can't misread, a result in words |
| **Dara, retaker** | Took it 10 weeks ago; finished two modules | See what moved since then, and what to work on now |
| **Vanna, low scores** | Scored 1 or 2 on three statements; feels judged | Kind words, one small step, privacy |
| **Phone user** | Takes it on the bus | One statement at a time; big buttons |

---

## 6. Current-state vs future-state journey

| Moment | Today | Proposed |
| --- | --- | --- |
| First visit | A subtitle; the form at the bottom after other cards | "Six short statements, about 3 minutes. Only you can see your answers." **Start** |
| Answer | Barrier name, statement, What does this mean?, 1 to 5 | The statement first, in large text; buttons "1 Rarely true … 5 Almost always true"; What does this mean? folded |
| Note | None | "Anything going on right now? (optional, private)" |
| Save | The form clears; the table updates | "Saved." with **Your focus now** and what changed since last time |
| Result | Table, baseline and latest; % change | Each barrier: "Holds you back: a lot / some / a little" with score and a small history line; **Your focus now** in words |
| Meaning | AI buttons | Plain words always; **Explain it for me** (AI) when on |
| Action | "What should I practise this week?" button | Practices shown at once for the focus barriers, with Do it now, Add as a habit, and a plan link |
| Retake | Form always open | Form behind **Take it again**, with "Best after {date}" when recent |
| History | Baseline and latest only | Every take, its note, and **Remove this take** |

---

## 7. Business requirements

The five-step method: question, delete, simplify, accelerate, automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-65-01 | Must the result show raw scores under a barrier's name? No: it shows how much the barrier holds the user back, in words, with the score beside it (D-65-1) | Product owner | P-01, P-03 |
| BR-65-02 | Must the meaning need AI? No: a rule turns scores into plain words; AI only makes them personal (D-65-2) | Product owner | P-05 |
| BR-65-03 | Must the form always be open? No: open on a first visit and when a retake is due; otherwise one button away (D-65-3) | Product owner | P-07 |
| BR-65-04 | Must the overall % stay? No: per-barrier change is clearer; the % moves into details | Design reviewer | P-04 |

### 7.2 Step 2 – Delete

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-65-05 | Delete the second retake notice; one notice states the one rule that applies | Design reviewer | P-08 |
| BR-65-06 | Delete the "What should I practise this week?" button; practices show for the focus barriers | Design reviewer | P-10 |
| BR-65-07 | Delete "moved to step gaps" wording; retired rows fold under "Older takes measured two more barriers" | Design reviewer | P-15 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-65-08 | Three bands, used everywhere: 1–2 **a lot**, 3 **some**, 4–5 **a little** (the same cut-off as the practice rule, 3 or less) | Product owner | P-01 |
| BR-65-09 | Page in three parts: **Your focus now**, **Your six barriers**, **Take it again** (or **Take it** on a first visit) | Design reviewer | P-06 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-65-10 | The take fits in about three minutes; the explanation is folded, not skipped | Design reviewer | P-16 |
| BR-65-11 | After saving, the result and the first practice are on screen without scrolling | Design reviewer | P-13 |

### 7.5 Step 5 – Automate

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-65-12 | Each barrier has one link into the app (fear journal, dream clarity, Today Focus, …) chosen by rule | Developer | P-11 |
| BR-65-13 | The retake date is worked out from the last take and modules finished (today's 4-week and 12-week rules) | Developer | P-07, P-08 |

### 7.6 The method applied to this BRD

Candidates deleted while writing:

- **Renaming the six barriers to their positive side** ("Aiming high"). Deleted: the method speaks of barriers,
  and the names appear in modules and journals; D-65-1 fixes the reading without renaming.
- **Reversing the scale so 5 means "holds me back a lot".** Deleted: it would change the meaning of every saved
  take.
- **Scoring the user from their plan data** (for example, persistence from paused tasks). Deleted: the score is
  the user's own judgement (AH-FR-24); FR-65-11 only offers links.
- **A shareable result card.** Deleted: the answers are private.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-65-01 | **Heading**: "Assessment" with "See which of six common barriers holds you back most, and do one thing about it." and a privacy line: "Only you see your answers and notes." plus, for cohort members, "Your coach sees one number: your improvement since your first take." (BO-03; Q-65-6) | E, P | – | Must |
| FR-65-02 | **First visit**: one card, "Six short statements, about 3 minutes. There are no right answers." with **Start**. The rest of the page waits until the first take is saved | E | 9 | Must |
| FR-65-03 | **The take**: each statement in large text with the barrier's name small above it; five buttons labelled "1 Rarely true", "2", "3 Sometimes", "4", "5 Almost always true"; **What does this mean?** folded with the two stories, as today. On a wide screen all six show; on a phone one at a time with "{n} of 6" and Back. Save needs all six, as today | E, F | 10 | Must |
| FR-65-04 | **Note** (D-65-4): after the six, "Anything going on right now that shapes these answers? (optional, private)" saves with the take and shows in history. Never sent to AI unless the user turns on Explain it for me and ticks "Include my note" | U, P | – | Should |
| FR-65-05 | **Same-day save**: if a take exists today: "You already took it today. Saving replaces this morning's answers." with **Replace** / **Cancel** | P | – | Must |
| FR-65-06 | **Your focus now** (D-65-2): after a take, the one or two barriers in the **a lot** band (or the lowest **some**, if none), in plain words from a rule, e.g. "Fear of failure holds you back most right now. You told us you rarely try things that might not work." When all are **a little**: "None of the six holds you back much right now. Take it again in about 12 weeks." | E, U | 2, 8 | Must |
| FR-65-07 | **Your six barriers** (D-65-1): each row shows the barrier, "Holds you back: a lot / some / a little", the score ("2 of 5, where 5 is best"), and a small line of every take. Change since the first take that measured it is shown per row ("up 1 since 12 Sep"). The overall % moves into **Details**, labelled "Average change since your first take (your coach sees this number)"; it is still computed as today, since progress metric BO-03 and the coach view use it | E | 1, 4, 8 | Must |
| FR-65-08 | **Retired barriers**: older takes' two extra barriers fold under "Older takes measured two more barriers. These are now part of each step's gaps." | E | 7 | Must |
| FR-65-09 | **Practise this week**: for each focus barrier, the practice shows at once (from the program list; with AI on, worded for the user, as today, marked AI suggestion). Each has **Do it now**, **Add as a habit** (as today), and the barrier's plan link (FR-65-11) | F, U | 6 | Must |
| FR-65-10 | **Explain it for me** (AI, when on): one button under Your focus now replaces the separate Explain my result and What changed cards; it explains the latest take and, after a retake, what changed. One rating | E | – | Must |
| FR-65-11 | **One link per barrier** (BR-65-12): Settling for average → **Raise a goal** (Goals list); Fear of failure and Avoiding criticism → **Write it in the fear journal** (as today, now shown in the a lot and some bands); Misplaced priorities → **Choose today's focus** (Today, BRD 55); Giving up too soon → **See paused and late work** (Tasks board, filtered); Unclear vision → **Check your dream's clarity** (Build my plan step 1, BRD 56) | U | 12 | Must |
| FR-65-12 | **Retake** (D-65-3): one notice with the one rule that applies ("It's been 10 weeks and you finished a module. A good time to take it again." or "Take it again after {date}."). When the last take is under 4 weeks old the form is folded behind **Take it again**; otherwise it is open under the result | P | 3, 5, 13 | Must |
| FR-65-13 | **After save**: "Saved." then Your focus now and, after a retake, "Since {date}: 2 barriers moved up, 1 moved down." with the rows that moved highlighted | P | 11 | Must |
| FR-65-14 | **History**: under Details, every take (date, six scores, note) with **Remove this take** (with undo, confirmed: "Your result will use your other takes.") | U | – | Must |
| FR-65-15 | **My inner blockers** (D-36-2) stays as its own section after Practise this week, with its anchor `#my-inner-blockers`; unchanged content | E | 9 | Must |
| FR-65-16 | **API**: the summary response gains, per take, the band per barrier and the focus barriers with their plain words (rule-based); a `note` field on the take (create and read); `DELETE /api/v1/chain-assessments/{id}` with restore; `retakeAfter` date and the rule that set it | U | 2, 13 | Must |
| FR-65-17 | **Phone (below 600 px)**: Your focus now first; barriers as cards, not a table; the take one statement at a time with large buttons (at least 44 px) | E, F | 10 | Must |
| FR-65-18 | **Usability test**: `docs/UX_TEST_ASSESSMENT.md`, five tasks (take it for the first time; say which barrier holds you back most; start this week's practice; retake and say what changed; remove a mistaken take), five users before (phase 1) and after (phase 3) | U | – | Must |
| FR-65-19 | **Docs**: `docs/UAT_V65.md`, `docs/km-review-v65.csv` (scale and band words reviewed with care), user guide (Assessment), API docs, CHANGELOG | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-65-01 | Privacy | Answers and notes are the user's own; admins never see them (D-23-3); coach access unchanged (only the BO-03 improvement %) and stated on the page (Q-65-6); the note goes to AI only with the tick in FR-65-04; inner blockers never reach AI (D-34-11/12) |
| NFR-65-02 | Integrity | Saved takes keep their scores; bands are worked out, not stored; the assistant never suggests a score (AH-FR-24) |
| NFR-65-03 | Tone | Words for low scores are kind and specific; no "bad", "fail" or red colour for a band; reviewed by the design and Khmer reviewers |
| NFR-65-04 | Accessibility | Each statement is a labelled radio group; the band is said in words, not colour only; the history line has a text equivalent |
| NFR-65-05 | Language | English and Khmer; Khmer review before release |
| NFR-65-06 | Quality | mvn verify (line ≥94%, branch ≥75%); frontend tests with --testTimeout=20000; SonarQube new-code gate; e2e with axe and a phone size |

---

## 10. User stories and acceptance criteria

| ID | Story | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-65-01 | First visit | No takes; I am in a cohort | I open Assessment | One card with Start, about 3 minutes, and the privacy line naming what my coach sees |
| AC-65-02 | Scale | The take | I look at a statement | Buttons read "1 Rarely true" to "5 Almost always true" |
| AC-65-03 | Direction | Fear of failure scored 5 | I read my result | "Fear of failure · Holds you back: a little · 5 of 5" |
| AC-65-04 | Focus | Scores 2, 4, 3, 5, 1, 4 | I save | Your focus now names Giving up too soon and Settling for average… (the a lot band) in plain words, with their practices shown |
| AC-65-05 | No AI | AI off | I save | Focus, plain words and practices show; no AI button |
| AC-65-06 | AI | AI on | I press Explain it for me | One explanation, marked AI suggestion, with one rating |
| AC-65-07 | Link | Unclear vision in a lot | I press Check your dream's clarity | Build my plan opens at step 1 for my dream |
| AC-65-08 | Same day | A take today | I save again | Replace / Cancel asked first |
| AC-65-09 | Retake folded | Last take 2 weeks ago | I open the page | The form is behind Take it again; "Take it again after {date}" |
| AC-65-10 | Retake due | 10 weeks and a module since | I open the page | One notice; the form is open |
| AC-65-11 | What moved | A retake | I save | "Since {date}: …" and the moved rows highlighted |
| AC-65-12 | History | Three takes | I open Details | All three with notes; Remove this take with undo |
| AC-65-13 | Old takes | A take with the retired barriers | I open Details | They fold under "Older takes measured two more barriers" |
| AC-65-14 | Phone | A 375 px screen | I take it | One statement at a time, "{n} of 6", Back |
| AC-65-15 | Inner blockers link | From Strengths and Gaps | I follow the link to #my-inner-blockers | The page opens at My inner blockers |

---

## 11. Success metrics / KPIs

| ID | Metric | Source | Target |
| --- | --- | --- | --- |
| KPI-01 | Test users who name the barrier holding them back most | Usability test (FR-65-18) | 5 of 5 after (baseline in phase 1) |
| KPI-02 | Users with a second take 4 to 16 weeks after the first | Takes | Baseline in phase 1; +50% |
| KPI-03 | Takes followed within a day by Do it now, Add as a habit or a barrier link | Front-end events | At least 50% |
| KPI-04 | Median time to finish a take | Front-end timing | Under 4 minutes |
| KPI-05 | Test rating "The page was kind and clear" (1 to 5) | Usability test | 4 or more |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

- Bands at 1–2, 3, 4–5 match how users read the scale; the usability test confirms it.
- Each barrier has one fitting place in the app to link to.

### 12.2 Constraints

- The six statements and the 1 to 5 scale stay; saved takes are not changed.
- AI is optional; everything except Explain it for me works without it.

### 12.3 Dependencies

- BRD 55 (Today Focus), BRD 56 (dream clarity), Tasks board filters, fear journal.

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | "Holds you back: a lot" feels harsh | Medium | Medium | Kind wording (NFR-65-03); a practice next to it; usability test |
| R-02 | Folding the form stops useful retakes | Low | Low | One button away; the notice says when |
| R-03 | Notes hold sensitive text | Medium | Medium | Private; AI only with a tick; removable with the take |
| R-04 | Bands hide small real changes | Low | Low | Scores and per-take lines stay visible |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-65-1 | Who is the named product owner? | Needed before sign-off |
| Q-65-2 | D-65-1: show "Holds you back: a lot / some / a little" with bands 1–2, 3, 4–5? | Yes |
| Q-65-3 | D-65-2: a rule-based focus and plain words, with AI only for Explain it for me? | Yes |
| Q-65-4 | D-65-3: fold the form when the last take is under 4 weeks old? | Yes |
| Q-65-5 | D-65-4: add an optional private note per take? | Yes |
| Q-65-6 | A coach sees the improvement % (BO-03) today, not the answers. Keep that, or hide it unless the participant shares it? | Keep it, and say so on the page |
| Q-65-7 | Are the barrier links in FR-65-11 the right places? | Confirm with the design reviewer |
| Q-65-8 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's page (FR-65-18); heading and privacy (FR-65-01); scale labels, same-day save (FR-65-03, 05); bands, six barriers rows, retired rows (FR-65-07, 08); API bands (FR-65-16, part) | Baseline, then a result that reads right |
| 2 | First visit, focus, after save (FR-65-02, 06, 13); practices at once, links, one AI button (FR-65-09 to 11); retake rule (FR-65-12); API focus and retake (FR-65-16, part) | Meaning and one action |
| 3 | Note, history and remove (FR-65-04, 14); inner blockers placement (FR-65-15); phone (FR-65-17); second test; UAT, Khmer, docs, CHANGELOG (FR-65-18, 19) | Over time, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
