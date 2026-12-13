# BRD – Reviews: look back in minutes, carry the lessons forward (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Reviews page** user experience |
| Version | 64.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-64-1) |
| Parent documents | CLAUDE.md (Review page: daily, weekly, monthly questions), BRD 16 (FR-16.1 diligence, FR-16.3 guided questions), BRD 27 (monthly pointer to Streamline), BRD 31 (DC-FR-50 reviews due by a dream's rhythm), BRD 34 (D-34-10 weekly inner blocker check-ins; D-34-11/12 private, no AI), BRD 53 (FR-53 ten-question diligence checkup), BRD 57 (FR-57 letter rank), BRD 59 (FR-59.3 gratitude note), BRD 9 (AI-FR-14 Draft with AI), [BRD 52](VMS_BRD_V52.0.0.md) (Close the day on Today, BR-52-15 answers from the day's records), [BRD 62](VMS_BRD_V62.0.0.md) (review rhythm; D-62-2 one source decides when a review is due), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 64.0.0 | First draft. Looks closely at the **Reviews** page, where the user records daily, weekly, monthly and quarterly reviews, sees which reviews are due, and looks back at past ones. It covers the following: the due list; starting a review; the form and its questions; filling answers from the user's own records; the diligence checkup; gratitude; inner blocker check-ins; what happens to next actions; reading past reviews; and the page on a phone. It changes no review data already saved. It proposes four decisions: questions become the fields (D-64-1); a review not tied to a dream counts for all dreams (D-64-2); next actions can become tasks (D-64-3); the Rank field leaves the form (D-64-4) | BA |

### 1.1 What "user experience" means here

User experience (UX) on the Reviews page is the whole experience a person has when they look back: how easy it is
to know which review is due and start it, how quick it is to answer when the app already knows what happened, how
calm and worthwhile the habit feels, and whether a review actually changes what they do next. Each requirement names
the quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user know which review to do now, and what each question asks? | E |
| **Efficient** | Can a weekly review be done in about ten minutes, with facts filled in for them? | F |
| **Pleasant** | Does it feel like a moment to think, not a long form to fill? | P |
| **Useful** | Do lessons and next actions reach the plan and Today, and can past reviews be read and compared? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026) of the following:
  - `ReviewsPage.tsx`:
    - The Reviews due card.
    - The `CrudModalForm` with Type, Draft with AI (weekly only), Date (date and time to the second), Rank, Vision Area, Dream, a list of guide questions, the ten-question diligence checkup (weekly and monthly), five free-text boxes, a gratitude box, and weekly inner blocker check-ins.
    - The history `DataTable` with filters and bulk archive.
  - `ReviewRhythmService.dueFor` (a review is due per dream and type when no review linked to that dream and type exists since the rhythm's last date).
  - `Review.java` (has `delayedTasks`).
- **CLAUDE.md**, which sets the daily, weekly and monthly questions.
- **Assumption**: most users who keep reviewing do weekly reviews; daily reviews will move to Today's
  **Close the day** (BRD 52). Phase 1 measures this (KPI-01).

---

## 2. Executive summary

Reviews are how a plan stays alive: the user sees what moved, what is stuck, and what changes next. The page
already has the right ingredients:
- guide questions for each review type
- an AI draft for weekly reviews
- the diligence checkup
- gratitude
- private inner blocker check-ins
- reviews that come due from each dream's rhythm

The experience joining them is heavy:

- **One long form for four kinds of review.** Daily, weekly, monthly and quarterly all show the same five boxes
  (Summary, Completed Tasks, Blocked Tasks, Lessons Learned, Next Actions). The questions for each type are a list
  beside the boxes, not the boxes themselves. CLAUDE.md asks "What is delayed?", and the data has a
  `delayedTasks` field, but the form has no such box; the AI draft pushes delayed items into Summary.
- **The user types what the app already knows.** Completed, overdue and blocked tasks sit in the user's own
  records, yet only the weekly AI draft fills them. With AI off, or for other types, the user types them by memory.
- **Due reviews multiply.** A rhythm is per dream, so three dreams with a weekly rhythm make three weekly reviews
  due. A general weekly review (no dream) clears none of them.
- **Extra fields get in the way.** The form has a date and time picker to the second, a single-letter **Rank**,
  and both Vision Area and Dream. The diligence checkup is ten yes/no questions to answer all or none. Several
  hints are English only.
- **Monthly and quarterly questions have no tools.** "Which dreams still matter?" asks about dreams but lists
  none, and offers no way to mark one to keep, revise or pause.
- **Next actions go nowhere.** They are text in the review. Nothing reminds the user of them, and the next review
  doesn't show them back.
- **Past reviews are rows in a table** with a cut-off Summary. There is no reading view, no "since last time",
  and no trend.

This BRD proposes:

1. **Due now**: one clear list of what to review, counted once per type (D-64-2), with **Start** and **Skip this
   time**.
2. **Question-led forms** (D-64-1): each type asks its own questions as its fields, short and in order.
3. **Facts filled in for you**: done, late and blocked work for the period comes from the user's records, without
   AI, and can be edited; AI writes only the summary when on.
4. **Last time**: the next actions from the previous review of that type, with "Done / Still to do / Drop".
5. **Monthly and quarterly tools**: the user's dreams or vision areas listed, each with **Keep**, **Revise**, or
   **Pause**.
6. **Next actions into the plan** (D-64-3): each line can become a task, due tomorrow if wanted so it shows on Today.
7. **A history to read**: each review opens as a page; a small trend shows reviews kept and diligence over time.

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Area | Problem | Quality |
| --- | --- | --- | --- |
| P-01 | Form | One form for four types; the guide questions are a list, not the fields | E |
| P-02 | Delayed | No "What is delayed?" box, though CLAUDE.md asks it and the data has `delayedTasks`; the AI draft folds it into Summary | U |
| P-03 | Facts | Completed, late and blocked work is typed from memory; only the weekly AI draft fills it | F |
| P-04 | Due | Due reviews are per dream and type; several dreams make several of the same review due | E, F |
| P-05 | Due | A review with no dream never clears a due review | U |
| P-06 | Due | No "Skip this time"; a missed review stays due until done | P |
| P-07 | Fields | Date and time to the second; single-letter Rank; Vision Area and Dream both asked | E |
| P-08 | Diligence | Ten yes/no answers, all or none; the score shows only as a % in the table | P |
| P-09 | Monthly | "Which dreams still matter?" lists no dreams and offers no Keep / Revise / Pause | U |
| P-10 | Quarterly | "Are these still the right vision areas?" lists no vision areas | U |
| P-11 | Next actions | Free text that leaves the review; not tasks, not on Today | U |
| P-12 | Last time | The previous review's next actions are not shown back | U |
| P-13 | History | A table with a cut-off Summary; no reading view; no trend | E, U |
| P-14 | Delete | Delete permanently sits in each row's menu next to Archive | P |
| P-15 | Language | Some strings are English only (rank and gratitude hints, "{type} review questions", one diligence question, "Edit Review") | E |
| P-16 | Daily | Daily reviews here and Close the day on Today (BRD 52) are two ways to do one thing | E |
| P-17 | Phone | A long modal form; ten toggle rows; the table scrolls sideways | E, F |

### 3.2 Business objectives

| ID | Objective | Measure |
| --- | --- | --- |
| OBJ-01 | More users keep a weekly review | Users with a weekly review in 3 of the last 4 weeks (KPI-01) |
| OBJ-02 | Reviews take less time | Median time from Start to Save (KPI-02) |
| OBJ-03 | Reviews change the plan | Next actions turned into tasks (KPI-03); dreams marked at monthly reviews (KPI-04) |
| OBJ-04 | Due reviews are trusted | Due reviews skipped or done, not left (KPI-05) |
| OBJ-05 | The page is pleasant | Test rating (KPI-06) |

---

## 4. Scope

### 4.1 In scope

- The Reviews page: due list, starting, the form per type, filled facts, last time, diligence, gratitude, inner
  blocker check-ins, next actions, monthly and quarterly tools, history and reading view, phone.
- Server:
  - a facts endpoint for a period
  - due counting (D-64-2)
  - skip
  - next actions to tasks (D-64-3)
  - the `delayedTasks` field used by the form
- Close the day (BRD 52) uses the same daily form.
- Usability tests, UAT, Khmer review, docs.

### 4.2 Out of scope

- The review rhythm itself (BRD 62).
- Today's weekly notice (BRD 62 D-62-2), which reads the same due list.
- Streamline reviews (BRDs 27, 30, 45, 46); the monthly link stays.
- Coach access: coaches read reviews only as today's rules allow (D-6, D-19-3).
- Excel export columns (unchanged; `delayedTasks` already exported if present).

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Stakeholder | Interest |
| --- | --- |
| Sponsor | A habit that keeps plans alive |
| Product owner | Decisions D-64-1 to D-64-4 |
| Design reviewer | Four review types that feel distinct and short |
| Khmer reviewer | New and missing strings |
| Developer | No loss of saved review data |

### 5.2 Personas

| Persona | Situation | Needs |
| --- | --- | --- |
| **Sokha, new reviewer** | Three dreams, each with a weekly rhythm; sees three reviews due | One weekly review that covers them all |
| **Dara, Friday reviewer** | Ten minutes on Friday afternoon | Facts filled in; three questions; next week's top 3 onto Today |
| **Vanna, monthly thinker** | First Sunday of the month | Each dream listed to keep, revise or pause |
| **Phone user** | Reviews on the bus | A short form, one question at a time |

---

## 6. Current-state vs future-state journey

| Moment | Today | Proposed |
| --- | --- | --- |
| Arrive | "Reviews due" card per dream and type, then a Create review button and a table | **Due now**: one line per type ("Weekly review · due since Fri"), with the dreams it covers; **Start** / **Skip this time**; then **Start another review** |
| Start | A long modal with Type, Date to the second, Rank, Area, Dream | A page-width review with the type and period at the top ("Weekly review · 6–12 Dec"); dream optional under **What does it cover?** (all dreams by default) |
| Facts | Typed by hand, or AI draft (weekly) | **What happened**: done, late, blocked for the period, filled from records, edit or remove lines |
| Last time | Not shown | **Last time you planned**: previous next actions with Done / Still to do / Drop |
| Questions | Guide list beside five generic boxes | The type's own questions, one box each |
| Monthly | Questions only | Each dream with Keep / Revise / Pause |
| Next actions | Text | Each line can become a task, or a task due tomorrow (shows on Today) |
| Save | Saved; form clears | "Review saved." with what it did (2 tasks added, 1 dream paused) and **Read it** |
| Look back | Table rows | A reading view per review; a strip of reviews kept per week; diligence over time |

---

## 7. Business requirements

The five-step method: question, delete, simplify, accelerate, automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-64-01 | Must every type have the same five boxes? No: each type asks its own questions (D-64-1). Saved fields stay the same columns | Product owner | P-01, P-02 |
| BR-64-02 | Must a review be per dream to count? No: a review that covers all dreams counts for each dream's rhythm of that type (D-64-2) | Product owner | P-04, P-05 |
| BR-64-03 | Must a review's time be exact to the second? No: a review has a date; the time is kept but not asked | Product owner | P-07 |
| BR-64-04 | Must Rank be in the review form? No: it was for ordering a list, and reviews are ordered by date (D-64-4) | Product owner | P-07 |

### 7.2 Step 2 – Delete

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-64-05 | Delete the Rank field from the form; keep saved values and the filter only when some review has one | Developer | P-07 |
| BR-64-06 | Delete Vision Area from the form; it comes from the dream (a review of a vision area is chosen in What does it cover?) | Developer | P-07 |
| BR-64-07 | Delete Delete permanently from the row menu; it stays for archived reviews only | Design reviewer | P-14 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-64-08 | One daily form, used by Reviews and by Close the day on Today (BRD 52) | Developer | P-16 |
| BR-64-09 | The diligence checkup is folded, optional, and saved only when all ten are answered, as today; it shows how many are left | Design reviewer | P-08 |
| BR-64-10 | Plain words: "What happened", "Last time you planned", "Your answers", "Next" | Design reviewer | P-01 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-64-11 | Facts for the period come from records, no AI needed (as BR-52-15) | Developer | P-03 |
| BR-64-12 | A weekly review can be saved in under ten minutes with filled facts | Design reviewer | P-03 |
| BR-64-13 | Next actions become tasks in one tap each | Product owner | P-11 |

### 7.5 Step 5 – Automate

| ID | Requirement | Owner | Problem |
| --- | --- | --- | --- |
| BR-64-14 | The next review of a type shows the last one's next actions | Developer | P-12 |
| BR-64-15 | Monthly and quarterly reviews list the user's dreams or vision areas with their progress | Developer | P-09, P-10 |
| BR-64-16 | One service decides what is due, for the Reviews page, Today and email (BRD 62 D-62-2) | Developer | P-04 |

### 7.6 The method applied to this BRD

Candidates deleted while writing:

- **A score for each review** ("Your week: 72%"). Deleted: progress is already on the dream; a score turns reflection
  into grading.
- **Required answers for every question.** Deleted: a short honest review beats a skipped one; only one answer is
  needed to save.
- **AI review drafts for every type.** Deleted: facts come from records (BR-64-11); AI stays for the weekly
  summary only, when on.
- **Streaks with badges.** Deleted: the strip of reviews kept (FR-64-17) shows the habit without pressure.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-64-01 | **Heading**: "Reviews" with "Look back, then decide what changes next." | E | – | Must |
| FR-64-02 | **Due now** (D-64-2): one line per review type that is due, e.g. "Weekly review · due since Fri 12 Dec · covers 3 dreams", with **Start** and **Skip this time**. When nothing is due: "Nothing due. Your next review: Weekly on Friday." and **Start a review** | E | 2, 16 | Must |
| FR-64-03 | **Skip this time** records a skip for that type and period (no review is created); the line leaves Due now; the history shows "Skipped" for that period | P | – | Must |
| FR-64-04 | **Start a review**: choose Daily, Weekly, Monthly or Quarterly as four cards, each with one line ("Weekly · 10 minutes · what moved, what's stuck, top 3 next week") | E | – | Must |
| FR-64-05 | **Review page**: the review opens full width (not a modal), with the type and period at the top ("Weekly review · 6–12 Dec") and **Change** for the date. **What does it cover?**: All my dreams (default), one vision area, or one dream | E | 3, 6 | Must |
| FR-64-06 | **Questions are the fields** (D-64-1). Daily: What did I complete? What moved forward? What is delayed? What is blocked? The next action for tomorrow. Weekly: Which goals moved? What is overdue or blocked? Which partner needs a follow-up? What should change? Top 3 for next week. Monthly: the dreams list (FR-64-10), What is missing (partners, resources)? New dreams to add? Quarterly: the vision areas list (FR-64-11), What worked? What didn't? What changes next quarter? Each answer saves to the existing columns (mapping in the user guide); **delayed** saves to `delayedTasks` | E, U | 1, 10 | Must |
| FR-64-07 | **What happened** (BR-64-11): for the period and what it covers, lists from the user's records: done tasks, tasks that moved forward, late tasks, blocked tasks (with their reason), partners waiting on a follow-up. Each line can be removed or edited; the lists fill the matching answers. With AI on (weekly), **Write a summary with AI** drafts the summary only | F | 11 | Must |
| FR-64-08 | **Last time you planned** (BR-64-14): the next actions of the previous review of this type, each with **Done**, **Still to do** (carried into this review's next actions) or **Drop** | U | 14 | Must |
| FR-64-09 | **Next actions** (D-64-3): each line has **Make it a task** (choose the step; owner me; due date suggested by type: tomorrow, next Friday, end of month) and **Do it next** (the same, due the next working day, so it shows on Today; there is no separate Today item). Done lines show "Task added · Open" | U, F | 13 | Must |
| FR-64-10 | **Monthly: your dreams**: each active dream with progress and target date, and **Keep** / **Revise** (opens the dream in a side panel) / **Pause** (with undo). Choices are saved in the review's summary as a line each | U | 15 | Must |
| FR-64-11 | **Quarterly: your vision areas**: each with its dreams count and progress, and **Keep** / **Revise** / **Pause** | U | 15 | Should |
| FR-64-12 | **Diligence checkup** (weekly and monthly): folded under "Check how you worked (optional, 10 questions)"; answers all ten or none as today; shows "{n} left"; after saving, the reading view shows the score with last month's | P | 9 | Must |
| FR-64-13 | **Gratitude** and **inner blocker check-ins** (weekly) stay, each folded with its one-line purpose; check-ins keep D-34-10/11/12 (private, never sent to AI) | P | – | Must |
| FR-64-14 | **Save**: needs one answer. Then "Review saved." with what it did ("2 tasks added · 1 dream paused · due review cleared for 3 dreams") and **Read it**. Leaving with unsaved answers asks first | P, U | – | Must |
| FR-64-15 | **Close the day** on Today (BRD 52) opens the same daily form, filled the same way (BR-64-08) | E | 8 | Must |
| FR-64-16 | **History**: a list by date (type, period, what it covers, first line of the summary, "Skipped" lines), with filters for type and dream; **Rank** filter only when a review has a rank (D-64-4). Delete permanently only on archived reviews | E | 5, 7 | Must |
| FR-64-17 | **Reading view**: a review opens as a page with its answers under their questions, its facts, its next actions and their state (task added, done), and **Edit**. A strip at the top of the history shows reviews kept per week for 12 weeks, and the diligence score over time | U | – | Should |
| FR-64-18 | **API, facts**: `GET /api/v1/reviews/facts?type=&from=&to=&dreamId=` returns done, moved, late, blocked tasks and partners waiting, from the user's own records | F | 11 | Must |
| FR-64-19 | **API, due** (D-64-2): a review with no dream (all dreams) clears the due review of that type for every dream with that rhythm; a review of a vision area clears it for that area's dreams. `POST /api/v1/reviews/due/skip` records a skip per type and period | E | 2 | Must |
| FR-64-20 | **API, next actions**: `POST /api/v1/reviews/{id}/next-actions/{index}/task` creates a task (with a due date chosen by the page) and remembers the link; the review's next actions are stored as lines with their state | U | 13 | Must |
| FR-64-21 | **Language**: every string on the page through translation, including those listed in P-15 | E | – | Must |
| FR-64-22 | **Phone (below 600 px)**: Due now first; the review shows one section at a time with Next / Back; the history is a list, not a table | E, F | – | Must |
| FR-64-23 | **Usability test**: `docs/UX_TEST_REVIEWS.md`, five tasks (do the weekly review that is due; carry last week's actions; turn one next action into a task; pause a dream in a monthly review; find what you decided three weeks ago), five users before (phase 1) and after (phase 3) | U | – | Must |
| FR-64-24 | **Docs**: `docs/UAT_V64.md`, `docs/km-review-v64.csv`, user guide (Reviews, field mapping), API docs, CHANGELOG | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-64-01 | Speed | Facts for a month return in under 700 ms at the 95th percentile for a user with 500 tasks |
| NFR-64-02 | Privacy | Facts and reviews are the user's own; coaches read only as allowed today (D-6, D-19-3); admins never see review content (D-23-3); inner blocker check-ins never reach AI (D-34-11/12) |
| NFR-64-03 | Data | Saved reviews keep all fields; Rank and Vision Area values stay and show in the reading view |
| NFR-64-04 | Accessibility | Each question is a labelled field; Keep / Revise / Pause are buttons with the dream's name in their label; the saved message uses a polite live region |
| NFR-64-05 | Language | English and Khmer; Khmer review before release |
| NFR-64-06 | Quality | mvn verify (line ≥94%, branch ≥75%); frontend tests with --testTimeout=20000; SonarQube new-code gate; e2e with axe and a phone size |

---

## 10. User stories and acceptance criteria

| ID | Story | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-64-01 | Due once | Three dreams with a Friday weekly rhythm; it is Friday | I open Reviews | One line "Weekly review · covers 3 dreams" |
| AC-64-02 | All dreams counts | That line | I save a weekly review covering all my dreams | No weekly review is due for any of the three |
| AC-64-03 | Skip | A monthly review due | I press Skip this time | It leaves Due now; the history shows "Skipped" for that month |
| AC-64-04 | Daily questions | I start a daily review | The form opens | Five questions, including "What is delayed?", which saves to `delayedTasks` |
| AC-64-05 | Facts | I finished 4 tasks this week; 2 are late; 1 is blocked | I start a weekly review | What happened lists them, the blocked one with its reason |
| AC-64-06 | Facts without AI | AI is off | I start a weekly review | The facts are filled; no AI control shows |
| AC-64-07 | Last time | Last week's next actions were A, B, C | I start this week's | They show with Done / Still to do / Drop; Still to do copies into this week's next actions |
| AC-64-08 | Make it a task | A next action line | I press Make it a task and choose a step | A task is created (owner me, due next Friday); the line shows "Task added · Open" |
| AC-64-09 | Monthly dreams | Four active dreams | I start a monthly review | Each shows with Keep / Revise / Pause; Pause pauses it with undo |
| AC-64-10 | Diligence | I answer 6 of 10 | I press Save | "4 left" shows, and Save asks me to answer all ten or clear them, as today |
| AC-64-11 | Saved | I save | – | "Review saved." with what it did and Read it |
| AC-64-12 | Close the day | On Today | I press Close the day | The same daily form opens, filled the same way |
| AC-64-13 | History | Ten reviews | I open one | The reading view shows its answers under their questions |
| AC-64-14 | Old review | A review saved before V64 with a Rank | I open it | The Rank shows in the reading view; nothing is lost |
| AC-64-15 | Delete | An active review | I open its menu | No Delete permanently; it appears once archived |
| AC-64-16 | Khmer | Language Khmer | I open the page | No English strings |
| AC-64-17 | Phone | A 375 px screen | I do a weekly review | One section at a time with Next / Back |

---

## 11. Success metrics / KPIs

| ID | Metric | Source | Target |
| --- | --- | --- | --- |
| KPI-01 | Active users with a weekly review in 3 of the last 4 weeks | Reviews | Baseline in phase 1; +50% |
| KPI-02 | Median time from Start to Save, weekly | Front-end timing | Under 10 minutes |
| KPI-03 | Next actions turned into tasks | Review lines | At least 40% |
| KPI-04 | Monthly reviews with at least one dream marked | Reviews | At least 60% |
| KPI-05 | Due reviews left undone for more than 7 days | Due service | 50% fewer than the baseline |
| KPI-06 | Test rating "Reviewing felt worth my time" (1 to 5) | Usability test | 4 or more |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

- The user's task, step and partner records hold enough to fill What happened for most users.
- Users prefer one review across dreams; those who want one per dream choose the dream in What does it cover?

### 12.2 Constraints

- Existing review columns stay; new answers map to them, and next action lines are a new child table.
- AI only drafts the weekly summary, and only when AI is on.

### 12.3 Dependencies

- BRD 52 (Close the day), BRD 62 (rhythm; D-62-2 one due service).
- The task creation API; Today shows tasks due that day.

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | An all-dreams review hides that one dream got no thought | Medium | Medium | The monthly dreams list (FR-64-10) names each dream |
| R-02 | Skip becomes the habit | Medium | Medium | KPI-05; skips show in the history |
| R-03 | Filled facts make reviews feel automatic | Medium | Low | Facts are lists; the questions still ask what the user thinks |
| R-04 | The old five boxes hold data the new questions don't show | Low | Medium | Reading view shows every saved field; mapping in the user guide |
| R-05 | Make it a task creates tasks with weak steps | Low | Low | The user chooses the step; owner and date filled |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-64-1 | Who is the named product owner? | Needed before sign-off |
| Q-64-2 | D-64-1: each type's questions become its fields, mapped to the existing columns? | Yes |
| Q-64-3 | D-64-2: a review of all dreams (or a vision area) clears each dream's due review of that type? | Yes |
| Q-64-4 | D-64-3: next actions can become tasks, stored as lines with their state? | Yes |
| Q-64-5 | D-64-4: remove Rank from the review form, keeping saved values? | Yes |
| Q-64-6 | Should a skipped review count in KPI-01 as kept? | No |
| Q-64-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's page (FR-64-23); Due now, skip, due counting (FR-64-02, 03, 19); history list, delete only when archived, language (FR-64-16, 21); Rank and Area out of the form (D-64-4) | Baseline, then a page that says what to do |
| 2 | Start cards, review page, questions as fields, What happened, Last time (FR-64-04 to 08, 18); diligence, gratitude, check-ins folded (FR-64-12, 13); save message (FR-64-14); Close the day shares the daily form (FR-64-15) | Reviews that are quick and specific |
| 3 | Next actions into tasks (FR-64-09, 20); monthly and quarterly tools (FR-64-10, 11); reading view and strip (FR-64-17); phone (FR-64-22); second test; UAT, Khmer, docs, CHANGELOG (FR-64-23, 24) | Reviews that change the plan, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
