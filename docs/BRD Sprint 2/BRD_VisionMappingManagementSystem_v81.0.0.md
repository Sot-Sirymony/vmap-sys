# Business Requirements Document

> **Document note:** BRD **V81.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V80.0.0. Everything in those documents stays in force unless a requirement below changes it. It changes
> how the **Weekly Review** and **Monthly Review** pages are presented and filled in (FR-16, FR-53, GS-FR-30, V27,
> V31, V34, V66). It does not remove any data, any review field or any rule of the method.
>
> **Source:** the product owner's request of 21 Dec 2026 to draft V81 instead of building V80 first. V80 listed
> "Weekly and Monthly Review made short (ReviewsPage, 766 lines)" as its first other candidate. Checked against
> `main` at `151e953`: `frontend/src/pages/ReviewsPage.tsx`, `components/growth/WeeklySummaryPanel.tsx`,
> `components/growth/MonthlySummaryPanel.tsx`, `components/inner-blockers/WeeklyInnerBlockerCheckins.tsx`,
> `components/layout/nav-items.ts`, `backend/.../service/ReviewService.java` and `ReviewRhythmService.java`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v81.0.0 · **Status:** Decisions D-81-1 to D-81-6
> answered (all option A, 21 Dec 2026); ready to build · **Date:** 21 Dec 2026

---

## 1. Executive Summary

A weekly review should answer four questions in about ten minutes: **What moved? What is stuck? What did I learn?
What are my top three for next week?** VMS asks all of the right questions, but on one long form. A weekly review
today shows about 30 inputs at once: type, date, rank, vision area, dream, a 10-question diligence checkup and its
note, five free-text boxes, gratitude, the week, the top verse, next week's focus and the inner blocker check-ins.
Most of the facts the user is asked to type (completed tasks, blocked tasks) are already in VMS.

V81 keeps the method and the data and turns each review into a short guided path:

- **Start from what happened.** The week (or month) summary is read first, and the review starts from it. Completed
  and blocked work is filled in from the plan, not typed.
- **One question at a time.** The review walks through four or five short sections with a "1 of 5" count. Each
  section is one screen, so the user is never facing 30 fields at once.
- **Top three, for real.** "Top 3 priorities for next week" is chosen from the user's open tasks and steps, and those
  three show on Today next week. Typed text alone does not change the plan.
- **Optional parts stay optional, and look it.** The diligence checkup, gratitude, the verse and the inner blocker
  check-ins are offered once, folded, with a one-line reason to do them.
- **Monthly asks the monthly questions.** Keep, revise, pause or add dreams, with one click on each dream, not a
  free-text box.

V81 continues the plain-language work of V78 (dashboard), V79 (strengths and gaps) and V80 (get unstuck).

## 2. Project Background

### Current state (checked in the code, 21 Dec 2026)

| Area | What it does today |
|---|---|
| Sidebar | "Weekly Review" and "Monthly Review" both open `/reviews` with `?type=` (V66 D-66-9). Daily review is done by Close the day on Today (V52). |
| Page | `ReviewsPage.tsx` (766 lines): a summary panel, a "Reviews due" card, a create button, a filter panel and a table of every past review of every type. |
| Weekly summary | `WeeklySummaryPanel`: four groups of figures (This week; Dream and chains; Partners and gaps; Setbacks and passion) and **Write this week's review**. |
| Monthly summary | `MonthlySummaryPanel`: the month's figures and **Write this month's review**. |
| Review form | One modal with about 30 inputs: Type, Draft with AI, Date and time (to the second), Rank, Vision area, Dream, the guide questions as a read-only list, the 10 diligence questions and a note, Summary, Completed Tasks, Blocked Tasks, Lessons Learned, Next Actions, gratitude, Week (its Monday), Top verse, Next week's focus, inner blocker check-ins. |
| Guide questions | `REVIEW_GUIDES` lists the questions above the boxes, but the boxes are not the questions: "Which partner needs a follow-up?" has no box, and the five boxes have their own labels. |
| Rules | The diligence checkup is all ten or none (FR-53), checked in the page and on the server. The top verse and next week's focus open only on Sunday. A review written for a dream clears that dream's due review (V31). |
| AI | Draft with AI fills the five boxes from the last seven days (weekly only, AI on). |
| Monthly | Same form as weekly, plus a link to start a Streamline review (V27). Nothing in the form acts on a dream. |

### Strengths of the current feature (keep)

1. The questions come from the method and are in original wording (FR-16.3).
2. The diligence checkup measures planning and execution quality, not only output (FR-53).
3. The weekly summary already gathers the week's facts in one place (GS-FR-30).
4. Review rhythms per dream remind the user when a review is due (V31).
5. Inner blocker check-ins and the gratitude note connect the review to the growth modules (V34).
6. Every past review stays, can be filtered and is exported to Excel and the plan PDF.

### Gaps and complexity (change)

| # | Gap | Effect on the user |
|---|---|---|
| G1 | One long form | About 30 inputs in one modal. The review feels like paperwork and is put off. |
| G2 | Typing what VMS knows | Completed and blocked tasks are typed by hand, though the plan holds them. |
| G3 | Questions and boxes do not match | The guide questions sit in a list; the boxes below have other labels. The user must map one to the other. |
| G4 | Top 3 goes nowhere | "Top 3 priorities for next week" is free text; it does not reach Today or the plan. |
| G5 | Monthly cannot act | "Which dreams should be paused?" is answered in a text box; pausing is done later, on another page. |
| G6 | Inputs from inside the system | Date and time to the second, Rank, Week (its Monday), Vision area and Dream pickers shown on every review. |
| G7 | Optional parts look required | The diligence checkup, gratitude, verse and check-ins are shown open, between the required parts. |
| G8 | Past reviews crowd the page | The table of all reviews of all types sits under the summary, on the page meant for this week's review. |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-81-1 | A weekly review fits in ten minutes | A weekly review with no optional parts needs at most 6 typed answers. |
| BO-81-2 | Nothing VMS knows is typed again | Completed and blocked work is filled in from the plan for the review's period. |
| BO-81-3 | Next week's top three reach the plan | The three chosen items show on Today in the next week. |
| BO-81-4 | Monthly decisions act on dreams | Keep, revise, pause or add is one action per dream from the monthly review. |
| BO-81-5 | More reviews are finished | The share of due weekly reviews written within 2 days rises (Growth metrics; "Too few users" below 10). |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**
- The Weekly Review and Monthly Review pages: summary, the guided review, and where past reviews are listed.
- Filling completed and blocked work from the plan, and choosing next week's top three from the plan.
- Monthly dream decisions (keep, revise, pause, add) from inside the review.
- The order and folding of the diligence checkup, gratitude, verse and inner blocker check-ins.
- The Khmer drafts and the tests for all of the above.

**Out of scope**
- Daily review (Close the day on Today, V52) and quarterly review, except that their records still list.
- Changes to the diligence questions, their all-or-none rule, review rhythms or due reviews.
- The weekly and monthly summary figures themselves (V66), except their place on the page.
- Removing any review field: every field stays in the data, the API, the Excel export and the plan PDF.
- The Claude connector, except that any field made optional on screen stays optional there too.

### Project Deliverables

1. Decisions D-81-1 to D-81-6 answered by the product owner.
2. The guided weekly review, with completed and blocked work filled in from the plan.
3. Next week's top three, chosen from the plan and shown on Today.
4. The guided monthly review with dream decisions.
5. Past reviews moved to their own place, with the old links working.
6. Tests, Khmer drafts (`docs/km-review-v81.csv`), user guide, API notes and changelog.

## 5. Assumptions & Constraints

### Assumptions
- Users already have reviews of all four types; all of them must show, filter and export after V81.
- Most weekly reviews are written on Sunday or Monday, from the sidebar link or a due-review reminder.
- The Review record can hold links to up to three tasks or steps for "next week's top three" with a new, optional
  link table; existing reviews have none.

### Constraints
- Follow `DESIGN.md`: one solid button per screen, status in words, no card inside a card, no emoji.
- No record is deleted. Archive and restore stay as they are.
- Old links (`/reviews`, `/reviews?type=WEEKLY&week=`, `?type=MONTHLY`, due-review buttons, keyboard shortcuts) keep
  working.
- Coverage minimums are not lowered.

### 5.3 Decisions for the product owner

| ID | Question | Options | Answer (21 Dec 2026) |
|---|---|---|---|
| D-81-1 | How is the weekly review filled in? | **A.** A guided path, one short section per screen, with a "1 of 5" count and Back; it can be saved and finished later. **B.** Keep one form, fold the optional parts and match the boxes to the questions. | **A** (recommended) |
| D-81-2 | Completed and blocked work | **A.** Filled in from the plan for the review's week (tasks and steps done; tasks Blocked or with an open obstacle), as a list the user can untick or add a line to. **B.** Offered as a "Fill from my week" button; boxes stay free text. | **A** (recommended) |
| D-81-3 | Next week's top three | **A.** Chosen from open tasks and steps (overdue and due next week first); saved as links on the review and shown on Today next week as "This week's top 3". **B.** Stay as free text. | **A** (recommended) |
| D-81-4 | Monthly dream decisions | **A.** Each active dream shows Keep, Revise, Pause and a note; Pause and Revise act on the dream (Revise opens the dream's edit form after the review), and "Add a new dream" opens the dream quick add. **B.** Record the decision on the review only; the user changes the dream later. | **A** (recommended) |
| D-81-5 | The optional parts (diligence, gratitude, verse, inner blocker check-ins) | **A.** One last section, "Go deeper (optional)", each folded with a one-line reason; Skip finishes the review. **B.** Keep them in place, folded. | **A** (recommended) |
| D-81-6 | Where past reviews live | **A.** A "Past reviews" link on the page opens the full table (all types, filters, archive) at `/reviews/history`; the review page shows only the last 3 of its type. **B.** Keep the table under the summary. | **A** (recommended) |

## 6. Functional Requirements

### 6.1 WP1 Rules and data

| ID | Requirement |
|---|---|
| FR-81-01 | A new review needs only its type; date defaults to now and the week to the current week's Monday (weekly) or the month (monthly). Rank, vision area and dream stay optional; a review started from a due review keeps its dream (V31). |
| FR-81-02 | A new endpoint returns the review's period from the plan: tasks and steps completed in the period, tasks Blocked or with an open obstacle, overdue tasks and requests waiting for a reply (D-81-2). It is scoped to the caller, like every plan read. |
| FR-81-03 | A review can link up to three open tasks or steps as next period's top three (D-81-3). Linking a fourth is refused with "Choose up to three." Archived or completed items stay linked and show as done. |
| FR-81-04 | Completed Tasks and Blocked Tasks are still stored as text, written from the ticked list (one line per item, with its code), so the Excel export, the plan PDF and the connector keep working. |
| FR-81-05 | A monthly dream decision (Keep, Revise, Pause) is stored on the review with the dream and an optional note. Pause sets the dream's status to Paused through the existing dream rules (D-81-4). |
| FR-81-06 | A review can be saved unfinished (a draft) and continued; a draft does not clear a due review and is not counted in Growth metrics. Only one draft per type and period. |
| FR-81-07 | The diligence checkup stays all ten or none, checked on the server for every path, the connector included (FR-53). |

### 6.2 WP2 The guided weekly review

| ID | Requirement |
|---|---|
| FR-81-08 | **Write this week's review** opens the guided review, with the week's summary figures folded at the top ("Your week in numbers"). |
| FR-81-09 | Section 1, **What moved**: the completed tasks and steps of the week, ticked; the user can untick an item or add a line. A one-line box asks "Anything else that moved?" |
| FR-81-10 | Section 2, **What is stuck**: blocked and overdue tasks and requests waiting for a reply, each with its next step in words (from V80 when built; until then, "Open the obstacle"). A box asks "What is in the way?" |
| FR-81-11 | Section 3, **What I learned**: one box, "What would you do differently?" (saved as Lessons Learned). |
| FR-81-12 | Section 4, **Next week's top 3**: a picker of open tasks and steps (overdue, then due next week, then by priority) and Next actions as an optional box. On Sunday, "Next week's focus" shows here too. |
| FR-81-13 | Section 5, **Go deeper (optional)**: the diligence checkup, gratitude, top verse and inner blocker check-ins, each folded with one line saying why to do it, and **Finish review** as the only solid button (D-81-5). |
| FR-81-14 | Every section shows its place ("2 of 5"), Back and Next; Esc asks before closing a review with unsaved answers, and Save and finish later keeps a draft. |
| FR-81-15 | Draft with AI (AI on) fills sections 1 to 4 in the same way as today; the user still checks each section before finishing. |
| FR-81-16 | The question asked and the box below it are the same words; `REVIEW_GUIDES` for weekly becomes the section titles. |

### 6.3 WP3 The guided monthly review

| ID | Requirement |
|---|---|
| FR-81-17 | **Write this month's review** opens the guided review with the month's figures folded at the top. |
| FR-81-18 | Section 1, **Your dreams**: each active dream with its progress and Keep, Revise or Pause, and a note. Pause asks to confirm. "Add a new dream" opens the dream quick add and returns to the review. |
| FR-81-19 | Section 2, **What is missing**: partners and resources the month showed were needed (gaps without a source, obstacles without a helper), with a link to add each. A box asks "What else is missing?" |
| FR-81-20 | Section 3, **Streamline**: "Which goal or step should you streamline this month?" picks one goal or step and starts a Streamline review for it after finishing (V27), or Skip. |
| FR-81-21 | Section 4, **Go deeper (optional)**: as FR-81-13, without the verse and check-ins. |

### 6.4 WP4 Top three on Today and past reviews

| ID | Requirement |
|---|---|
| FR-81-22 | Today shows "This week's top 3" from the latest finished weekly review, as one line per item with its status in words, inside the existing plan area (no new card). Done items read "Done". |
| FR-81-23 | The review page shows the last 3 reviews of its type, one line each, and a **Past reviews** link (D-81-6). |
| FR-81-24 | `/reviews/history` holds today's table, filters, archive and restore for every type. `/reviews` with no `type` opens it; `?type=WEEKLY` and `?type=MONTHLY` keep opening their pages. |
| FR-81-25 | Editing an old review opens the guided review with its saved answers; a review written before V81 opens with its text boxes filled and nothing ticked. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-81-01 | One solid button per screen; the guided review has one solid button per section (Next, or Finish review). |
| NFR-81-02 | Status and next step in words; colour only as a second signal. |
| NFR-81-03 | Every new string has a Khmer draft; the review file is `docs/km-review-v81.csv`. |
| NFR-81-04 | Keyboard only: every section, the pickers and the dream decisions work without a mouse; focus moves to the section title on Next and Back. |
| NFR-81-05 | The period endpoint (FR-81-02) answers in under 1 second for a user with 1,000 tasks on the Render plan. |
| NFR-81-06 | No change breaks the Claude connector, the plan PDF, the Excel export, the coach views or the review reminders. |
| NFR-81-07 | No file over 800 lines (NFR-47-06); `ReviewsPage.tsx` is split into the guided review, the sections and the history page. |
| NFR-81-08 | Sonar coverage on new code at or above 80%. |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-81-01 | A weekly review with no optional parts is finished with at most 6 typed answers, moving through sections with a "1 of 5" count. |
| AC-81-02 | Tasks completed this week appear ticked in What moved without typing; unticking one leaves it out of the saved review. |
| AC-81-03 | Choosing three items as next week's top 3 shows them on Today the next week; a fourth cannot be chosen. |
| AC-81-04 | In a monthly review, Pause on a dream sets it to Paused after a confirm; Keep changes nothing on the dream. |
| AC-81-05 | Answering 7 of the 10 diligence questions cannot be saved, and the section says why; answering none finishes the review. |
| AC-81-06 | Save and finish later keeps a draft; the due review stays due until the review is finished. |
| AC-81-07 | `/reviews`, `/reviews?type=WEEKLY&week=…`, `?type=MONTHLY` and the due-review buttons still open, with existing records. |
| AC-81-08 | A review written before V81 opens, edits and exports as before. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-81-1 to D-81-6 | Answered 21 Dec 2026: all option A |
| 2 Rules and data | WP1: FR-81-01 to FR-81-07 | Period endpoint, top-three links, dream decisions, drafts |
| 3 Weekly | WP2: FR-81-08 to FR-81-16 | The guided weekly review |
| 4 Monthly | WP3: FR-81-17 to FR-81-21 | The guided monthly review |
| 5 Today and history | WP4: FR-81-22 to FR-81-25 | Top three on Today, past reviews page, redirects |
| 6 Verify | Tests, Khmer drafts, UAT | AC-81-01 to AC-81-08 checked |

### Build note (21 Dec 2026)

Phases 2 to 6 are built, after V80. Where the build reads a requirement one way, it is said here.

- **FR-81-10 with V80:** each stuck item held up by an obstacle carries V80's next step (`nextStep`,
  `nextStepHelperName` on the period), and its link says it in the Obstacles page's words: Find help, Ask {name},
  Follow up with {name}, Waiting on {name} or Close. "Open the obstacle" is kept for an obstacle with no next step.
- **FR-81-18 and D-81-4:** Revise is offered on the "Review finished" panel, one button per dream; the dream editor
  does not open by itself.
- **FR-81-23:** an unfinished review's button reads Continue and is named "Continue the review of {date}", so its
  name starts with the word it shows.
- **NFR-81-06:** unfinished reviews are left out of the Excel export's Reviews sheet. The plan PDF has no reviews.
  The Claude connector still lists drafts, each with `draft: true`.
- **Header:** on `/reviews?type=MONTHLY` the header now says Monthly Review (it said Weekly Review since V66).

**Checks (phase 6):**

| Criterion | Where it is checked |
|---|---|
| AC-81-01 | `GuidedWeeklyReview.test.tsx` (keyboard alone, nothing typed); `e2e/reviews.e2e.ts` ("1 of 5" to "5 of 5") |
| AC-81-02 | `GuidedWeeklyReview.test.tsx`; `weeklyReviewModel.test.ts`; `e2e/reviews.e2e.ts` |
| AC-81-03 | `GuidedWeeklyReview.test.tsx` (no fourth); `ReviewV81FlowTests` (Today next week only); `e2e/reviews.e2e.ts` |
| AC-81-04 | `GuidedMonthlyReview.test.tsx`; `ReviewV81FlowTests` (Keep changes nothing); `e2e/reviews.e2e.ts` |
| AC-81-05 | `GuidedWeeklyReview.test.tsx` (1 of 10 refused, none finishes); `ReviewV81FlowTests` |
| AC-81-06 | `GuidedWeeklyReview.test.tsx`, `GuidedMonthlyReview.test.tsx`; `ReviewV81FlowTests` (still due); `e2e/reviews.e2e.ts` |
| AC-81-07 | `ReviewsPage.v66.test.tsx`, `ReviewsHistoryPage.test.tsx`; `e2e/reviews.e2e.ts` |
| AC-81-08 | `ReviewV81VerifyTests` (an old review opens, edits and exports) |
| NFR-81-01 | `e2e/reviews.e2e.ts` (one solid button in every section) |
| NFR-81-04 | `GuidedWeeklyReview.test.tsx` (Tab and Enter only; focus on the section title after Next and Back) |
| NFR-81-05 | `ReviewV81VerifyTests` (1,000 tasks, weekly and monthly period under 1 second on H2) |
| NFR-81-07 | Every file V81 added or split is under 800 lines; `ReviewsHistoryPage.tsx` is the largest at 472 |

**UAT for the product owner (about 15 minutes):**

1. Weekly Review, Write this week's review: tick or untick what moved, see "1 of 5", reach Finish with nothing typed.
2. In What is stuck, an obstacle with no helper shows Find help; the link opens in a new tab.
3. Choose three for next week's top 3; a fourth cannot be chosen. Next Monday, Today shows them in Your day.
4. Save and finish later on any section; the review shows as Unfinished with Continue, and stays due.
5. Monthly Review: Pause a dream (it asks first), Keep another; finish; only the paused dream changes.
6. Answer 7 of the 10 diligence questions and try to finish: it says why. Clear them and finish.
7. Open `/reviews`, an old bookmark `/reviews?type=WEEKLY&week=…` and a review written before V81.
8. Switch to Khmer and walk steps 1 and 5; note any wording for the Khmer reviewer.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Users who like the one form feel slowed by steps | Each section is short; Next keeps the answers; "Show all questions" on the first section lists every question with its section. |
| Filled-in lists are wrong (wrong week, time zone) | The period uses the user's time zone and the review's week; every item can be unticked; the week is shown in words on every section. |
| Pausing a dream from a review is too easy | Pause asks to confirm and can be undone from the dream (and with undo for 7 days). |
| Top three goes stale | Done items read "Done" on Today; the next weekly review replaces them. |
| Old bookmarks and exports rely on today's fields | Every field stays stored as today; the text boxes are still written; redirects are tested in page and e2e tests. |
| V80 and V81 both change Today | V81 adds one line to the existing plan area only; if V80 is built first, What is stuck reuses its next step words. |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-81-1 to D-81-6, runs UAT |
| Content advisor | Checks the section titles and the "why do this" lines keep to the method in original wording |
| Khmer reviewer | Reviews `docs/km-review-v81.csv` |
| Developer (Claude Code) | Builds phases 2 to 5, tests, documentation |

### Open questions

1. Should the quarterly review get the same guided path now, or in a later patch? (Proposed: later; it is used four
   times a year.)
2. Should a finished weekly review with a top three send the three to the Claude connector's `get_today`?
   (Proposed: yes, as part of FR-81-22, read-only.)
3. Should a draft review expire? (Proposed: no; it is replaced when the next period starts.)

### Order with V80

V80 (Get unstuck) and V81 are both decided and ready to build. Either can be built first. V81 phase 2 does not
depend on V80; FR-81-10 reuses V80's next step words when V80 is built and falls back to "Open the obstacle" until
then.

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-81-1 to D-81-6: option A | 21 Dec 2026 |
| | Developer | | |
