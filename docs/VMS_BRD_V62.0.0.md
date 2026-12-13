# BRD – Build my plan, step 7: a plan that fits your weeks, and a rhythm to look back (user experience)

Dec 13, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – **Build my plan, step 7 (Schedule and review)** user experience |
| Version | 62.0.0 – Draft |
| Date | 13 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-62-1) |
| Parent documents | BRD 11 (PB-FR-16 hours a week, weekly load, Spread the dates), BRD 31 (stage 8 Schedule, DC-FR-46 to DC-FR-50: load, month preview, review rhythm per dream saved with the plan, reviews due by rhythm, D-31-9 reminders only when turned on), BRD 8 (FR-70 weekly review on Today), [BRD 52](VMS_BRD_V52.0.0.md) (Close the day, Notices incl. weekly review), [BRD 55](VMS_BRD_V55.0.0.md) (day load from hours a week; working days Q-55-3), [BRD 60](VMS_BRD_V60.0.0.md) (task hours), [BRD 61](VMS_BRD_V61.0.0.md) (D-61-1: Dates and Schedule are separate steps; Fill with preview and undo), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 62.0.0 | First draft. Looks closely at **step 7 of Build my plan, Schedule and review**, where the user checks that the new work fits the hours they have each week, and chooses how often to look back at the dream. Covers hours and working days, how weekly load is counted and shown, Spread the dates, the month preview, the review rhythm and what it makes happen, and how this rhythm agrees with Today's weekly review notice and other dreams' rhythms. Builds on BRD 61 (Dates is step 6). It changes no plan rule; it proposes one change to how load is counted (D-62-1) and one to how Today decides a weekly review is due (D-62-2) | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has in step 7 of Build my plan: how easy it is to see whether
the plan fits their life, how quick and safe it is to make it fit, how pleasant it is to set a review habit, and
whether that habit then really shows up where they live (Today, Reviews, reminders). Each requirement names the
quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user see, in plain terms, which weeks are too full and what their review choices will do? | E |
| **Efficient** | Can they make the plan fit and set reviews in a minute, with sensible defaults? | F |
| **Pleasant** | Does it feel realistic and kind, with previews and undo, not a wall of warnings? | P |
| **Useful** | Is the load honest, and do the chosen reviews appear on the right days across Today, Reviews and email? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (13 Dec 2026): `ScheduleStage.tsx` (three sections: Your week, When the new work
  falls, Review rhythm), `draftModel.ts`:
  - `draftWork` counts a task's hours (or a new step's, when it has no tasks) **all in the week it is due**; items
    without a date or without hours are skipped, silently;
  - `overloadedWeeks` lists weeks where saved plus new hours exceed hours a week;
  - `spreadDates` moves items a week later, one at a time, only into weeks with room and only up to the parent's
    date; no preview, no undo;
  - `monthCounts` counts new goals, steps and tasks due per month (items, not hours);
  - `defaultRhythm`: plan up to 3 months → daily check-in and weekly (Sunday); up to 12 → plus monthly on the 1st;
    longer → weekly, monthly and quarterly, no daily;
  - hours a week is saved to the user's account on leaving the field (`savePlanCapacity`), not to the draft;
- `ReviewRhythmService.java`: the rhythm is **per dream**; it makes Daily, Weekly (on the chosen day), Monthly (on the
  chosen day) and Quarterly reviews due per dream; shown on Reviews and, only for users with reminders on, in the
  reminder email (D-31-9).
- `DailyPlanService.java`: Today's "weekly review is due" notice is **separate**: due 7 days after the last weekly
  review, on any day, whatever day the rhythm chose.
- **BRD 61 is assumed built first** (Dates is step 6; this is step 7).
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-62-7).

Assumption A-01: users have 2 to 4 dreams, each with its own rhythm; most set hours a week once; many tasks and steps
have no estimate.

---

## 2. Executive summary

Step 7 asks for hours a week, warns about weeks with more work than that (with **Spread the dates**), shows how many
new items fall due each month, and sets a review rhythm for the dream (daily check-in, weekly day, monthly day,
quarterly). The ideas are right. The experience has five gaps:

- **The load is lumpy and partly invisible.** A 12-hour step due on Friday counts as 12 hours in that one week, though
  the work happens over the weeks before it. Items without hours or dates are ignored without a word, so a week can
  look fine only because nothing was estimated.
- **There is no picture of the weeks.** Only overloaded weeks are listed, as text; the month preview counts items, not
  hours, so a month with ten 15-minute tasks looks busier than one with a 20-hour step.
- **Spread the dates is a black box.** It moves items a week later, one at a time, with no preview and no undo, and
  reports only how many moved.
- **Reviews are chosen per dream with no view of the whole.** Three dreams can each ask for a daily check-in and a
  Sunday review: three daily reviews and three Sunday reviews. Nothing shows the other dreams' rhythms or offers one
  review for all.
- **The rhythm and Today disagree.** The rhythm makes a weekly review due on the chosen day; Today's notice says a
  weekly review is due 7 days after the last one, on any day. The user picks Wednesday and Today nags on Saturday.
  Reminder emails follow the rhythm only if reminders are on, and the step does not say whether they are.

Smaller points: hours a week is saved to the account at once and used elsewhere (Today's day load), which the step
does not say; working days are not asked; "A two-minute check-in every day" does not say where that happens; the
suggested rhythm does not say why; the monthly day stops at 28; the step's name is close to "Check and add".

V62 fixes these in three phases: **an honest picture of the weeks** (hours and working days, load spread over each
item's window, a weekly chart, what is not counted), **make it fit, safely** (Spread with preview and undo, other
ways to fit), then **reviews that really happen** (rhythm with plain meaning and next dates, all dreams in view,
Today and reminders in agreement, phone, close-out).

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 13 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Load | All of an item's hours count in the week it is due | U |
| P-02 | Load | Items with no hours or no date are skipped without a count | E, U |
| P-03 | Load | Only overloaded weeks shown, as a text list; no view of all weeks | E |
| P-04 | Month preview | Counts items (goals, steps, tasks mixed), not hours | E |
| P-05 | Spread | Moves items later one by one; no preview, no undo, no list of what moved; only "Moved {n} item(s)" | P |
| P-06 | Spread | Only option offered; no other way to fit (fewer hours on an item, a later dream date, more hours a week) | U |
| P-07 | Hours | Saved to the account on blur, used by other pages; not said; no working days | E |
| P-08 | Rhythm | Per dream; other dreams' rhythms not shown; no shared review across dreams | U, F |
| P-09 | Rhythm | Today's weekly notice uses 7 days since the last review, not the chosen day | U |
| P-10 | Rhythm | Reminder emails follow the rhythm only when reminders are on; the step does not show the reminder state | E |
| P-11 | Rhythm | "A two-minute check-in every day" is not linked to Today's Close the day (BRD 52) or explained | E |
| P-12 | Rhythm | "Use the suggested rhythm" does not say why; no next dates shown | E |
| P-13 | Rhythm | Monthly day 1 to 28 only; no "last day of the month" | P |
| P-14 | Name | "Schedule and review" is close to "Check and add"; the step's two jobs are not stated | E |
| P-15 | Phone | Text lists of weeks; selects sized for desktop | E |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Users see whether the plan fits their weeks | Test question (KPI-01) |
| OBJ-02 | Plans are added without overloaded weeks, or with them knowingly | Database counts (KPI-05) |
| OBJ-03 | Reviews chosen here appear on the chosen days on Today, Reviews and email | Test task (KPI-02) |
| OBJ-04 | Users with several dreams are not asked for duplicate reviews | Database counts (KPI-06) |
| OBJ-05 | The step feels quick and calm | SUS (KPI-04) |

---

## 4. Scope

### 4.1 In scope

- Step 7 of Build my plan (**Schedule and review**): hours a week and working days, how load is counted (D-62-1), the
  weekly load chart, unestimated and undated items, Spread the dates with preview and undo, other ways to fit, the
  review rhythm (meaning, why, next dates), all dreams' rhythms and a shared review, reminder state, Today's weekly
  notice following the rhythm (D-62-2), phone and accessibility, English and Khmer.

### 4.2 Out of scope

Removed under step 2 of the method (see §7.6):

- Calendar sync or time blocks.
- Changing the review forms or questions (Reviews page).
- Turning reminders on from this step without the user's own choice in Settings (D-31-9).
- AI scheduling.
- Changing dates rules (BRD 61).

Unchanged: the rhythm is saved with the plan (DC-FR-48); reviews due per rhythm on Reviews (DC-FR-50); reminders only
when on (D-31-9); add all or nothing with undo; D-23-3.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides D-62-1, D-62-2 | To be named (Q-62-1) |
| Design reviewer | Screens, chart, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording, weekdays, months | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V62 gives them |
| --- | --- | --- |
| **Busy parent** (6 h a week) | Know if the plan is realistic | A weekly chart against their hours, with what is not counted |
| **Over-planner** | Make an overfull plan fit | Spread with preview and undo, plus other ways to fit |
| **Several dreams** | One review habit, not one per dream | All dreams' rhythms in view; "Review all my dreams together" |
| **Habit builder** | Reviews that show up on the right day | Next review dates; Today and email follow the rhythm |

---

## 6. Current-state vs future-state journey

| Moment | Current state | Future state (V62) |
| --- | --- | --- |
| Arrive | Three sections | Heading **Schedule and review** with one line: "Check the plan fits your weeks, then choose when you'll look back." Two parts: **Fit your weeks** and **Your review rhythm** |
| Hours | One number field | **Hours a week for your plans** and **Days you work on them** (Mon to Fri / every day / pick days), with "Used across VMS (Today, Build my plan). Saved to your account." and Undo after a change |
| Load | Due-week lump | Each item's hours spread over the working days from its start (today, or the step it waits for) to its due date (D-62-1), for saved and new work |
| Picture | Overloaded weeks as text | A **weekly chart** for the plan's weeks: bars of saved work and new work, a line at hours a week; over-full weeks marked with text; a table view |
| Not counted | Silent | "{n} items have no hours and {m} have no date, so they are not in the chart." with **Add hours** (opens Tasks or Steps filtered to them) |
| Month preview | Item counts | Removed; the chart's text summary gives hours per month |
| Fit | Spread the dates (no preview) | **Make it fit** with choices: **Spread the work** (preview old → new dates, Apply, Undo), **Give me more time** (moves the dream's date, with BRD 61's confirm), **I have more hours** (edit hours), **It's fine as it is** (keeps it; noted for Check and add as INFO) |
| Rhythm | Four controls and a suggest button | **Your review rhythm**: four plain rows with what each means and where it shows: Daily check-in ("Close the day on Today, 2 minutes"), Weekly review (day), Monthly review (day or Last day), Quarterly (on/off). "Suggested for a {n}-month plan: …" with **Use this** |
| Next dates | None | "Next reviews: Daily from tomorrow · Weekly Sun 21 Dec · Monthly 1 Jan" |
| Other dreams | Hidden | "Your other dreams: Health · weekly Sun · monthly 1st" and **Review all my dreams together** (one shared rhythm; each dream's review covers all) |
| Today and email | Today: 7 days since last; email only if reminders on | Today's weekly notice follows the rhythm's day (D-62-2); a line shows "Reminder emails: on" or "off · Turn on in Settings" |

---

## 7. Business requirements

The five-step method is applied to the step 7 UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-62-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-62-02 | No change alters plan rules, D-31-9 (reminders only when on), the rhythm being saved with the plan, AI rules or D-23-3 | Product owner | Trust |
| BR-62-03 | Step 7 is tested with five users before changes ship, and again after | Design reviewer | Measure first |
| BR-62-04 | One source decides when a review is due, used by Today, Reviews and email (D-62-2) | Product owner | P-09 |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-62-05 | Remove the month item-count preview | Design reviewer | P-04 |
| BR-62-06 | Remove duplicate daily and weekly reviews across dreams when the user chooses one shared rhythm | Planner | P-08 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-62-07 | One chart shows the weeks, the user's hours and what is too full | Planner | P-03 |
| BR-62-08 | Each rhythm choice says what it does and where it shows | Planner | P-11, P-12 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-62-09 | Making the plan fit offers more than one way, each with a preview | Planner | P-05, P-06 |
| BR-62-10 | A suggested rhythm can be taken in one tap, with its reason | Planner | P-12 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-62-11 | Load is spread over each item's working window automatically (D-62-1) | Planner | P-01 |
| BR-62-12 | Today's weekly notice follows the rhythm automatically (D-62-2) | Planner | P-09 |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Calendar sync | Out of scope as in BRD 52, 55, 61 | Users ask to see plan work in their calendar |
| Hours per day per weekday | Hours a week and working days are enough | Users with uneven weeks ask for it |
| AI rescheduling | Rule-based Spread with preview is explainable | – |
| Turn reminders on here | D-31-9: the user turns them on in Settings | – |
| A review rhythm per goal | Per dream (or shared) is enough | – |
| Keep the month preview | The chart covers it with hours | – |

Kept, but **simplified**: Make it fit has four choices; the chart shows up to 26 weeks with a "later weeks" summary.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-62-01 | **Heading line**: "Check the plan fits your weeks, then choose when you'll look back." Two parts with headings **Fit your weeks** and **Your review rhythm** | E | – | Must |
| FR-62-02 | **Hours and working days**: Hours a week for your plans (0.5 to 100, as today) and Days you work on them (Mon–Fri, Every day, or pick days; new user preference, migration). A line: "Used across VMS (Today, Build my plan). Saved to your account." Changing either shows "Saved" with Undo (10 seconds) | E, P | – | Must |
| FR-62-03 | **D-62-1, load over the window**: an item's estimated hours are spread evenly over the working days from its start (the later of today and the due date of the step it waits for) to its due date; saved work is counted the same way on the server (`planned` weeks). Items due within the current week count in this week | U | 11 | Must |
| FR-62-04 | **Weekly chart**: one bar per week from this week to the plan's last date (up to 26 weeks; later weeks summed in one line), stacked saved and new hours, a line at hours a week, over-full weeks marked "Too full" in text. Each bar's tooltip and the table view list the top new items in that week. A text summary gives hours per month | E | 7 | Must |
| FR-62-05 | **Not counted**: "{n} items have no hours and {m} have no date, so they are not in the chart." with **Add hours** (opens Tasks or Steps filtered to those items) and **Add dates** (opens Dates, Problems only) | E, U | – | Must |
| FR-62-06 | **Make it fit** (shown when any week is too full): **Spread the work** (moves new items later within their parent's date, BRD 61 rules; preview old → new; Apply; Undo), **Give me more time** (proposes a later dream date that removes the over-full weeks, with BRD 61's confirm and Undo), **I have more hours** (focuses the hours field), **It's fine as it is** (dismisses; Check and add shows one INFO line "2 weeks are fuller than your hours") | P, U | 9 | Must |
| FR-62-07 | **Spread preview**: lists every change; says what could not move and why ("its step is due that week"); nothing changes without Apply | P | 9 | Must |
| FR-62-08 | **Rhythm rows**: Daily check-in ("Close the day on Today, about 2 minutes", BRD 52), Weekly review (weekday), Monthly review (1 to 28 or **Last day**), Quarterly review (on/off, first day of each quarter). Each row says where it shows: "On Today and Reviews; in your reminder email if reminders are on" | E | 8 | Must |
| FR-62-09 | **Suggested rhythm with a reason**: "Suggested for a {n}-month plan: {summary}." with **Use this**; rules as `defaultRhythm` today | E, F | 10 | Must |
| FR-62-10 | **Next reviews**: a line with the next date of each chosen review, in the user's language | E | – | Must |
| FR-62-11 | **Other dreams**: a folded line listing the user's other dreams' rhythms; **Review all my dreams together** sets one shared rhythm (stored as the user's shared rhythm; dreams using it show "Shared"). With a shared rhythm, one Daily and one Weekly review cover all dreams on Today and Reviews; a dream can leave the shared rhythm (Q-62-3) | U, F | 6 | Should |
| FR-62-12 | **D-62-2, Today follows the rhythm**: Today's weekly review notice (BRD 52 Notices) shows when a Weekly review is due by the rhythm (`ReviewRhythmService.due`), not 7 days after the last one; with no rhythm at all, the 7-day rule stays as the fallback | U | 4, 12 | Must |
| FR-62-13 | **Reminder state**: "Reminder emails: on" or "Reminder emails: off · Turn on in Settings" (link opens Settings in a new tab); nothing is turned on here (D-31-9) | E | – | Must |
| FR-62-14 | **No reviews**: with every review off, a calm line "No reviews chosen. Looking back once a week helps most plans stay on track." and **Use the suggested rhythm**; never blocks | P | – | Must |
| FR-62-15 | **API**: user preference `working_days`; server load (`PlanCapacity.planned`) computed per D-62-1; a server helper for Spread and Give me more time proposals (rules only, next to `fill-dates`, BRD 61 FR-61-16); monthly `LAST` value in the rhythm; shared rhythm (user-level, nullable) used by `ReviewRhythmService.due`; Today's notice from the same service | – | 11, 12 | Must |
| FR-62-16 | **Phone (below 600 px)**: the chart scrolls horizontally inside its box, with the table view one tap away; Make it fit choices as full-width buttons; rhythm rows stacked | E | – | Must |
| FR-62-17 | **Usability test**: `docs/UX_TEST_PLAN_STEP7.md`, five tasks (say which weeks are too full and why; make the plan fit and undo; choose a rhythm and say when the next weekly review is; set one review for all dreams; say whether reminder emails will come), five users before (phase 1) and after (phase 3) | U | 3 | Must |
| FR-62-18 | Docs: `UAT_V62.md`, user guide (Build my plan, Schedule and review; Reviews), API (capacity, rhythm, spread), CHANGELOG, `km-review-v62.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-62-01 | Performance | Load for 26 weeks with 200 saved and 60 new items in under 300 ms; Spread proposal in under 500 ms |
| NFR-62-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. The chart has a text summary and a table; "Too full" is text; previews are tables; weekday and month names in the user's language |
| NFR-62-03 | Consistency | Today, Reviews and the reminder email use one due-review source (BR-62-04), covered by shared tests |
| NFR-62-04 | Trust | No date changes without preview and Apply; Undo for every batch, for hours and for the dream's date |
| NFR-62-05 | Privacy and security | Hours, working days and rhythm are the user's own; new endpoints user-scoped (404 otherwise) and in the access sweep; reminders unchanged (D-31-9); D-23-3 |
| NFR-62-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-62-01 – An honest picture** (Busy parent)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-62-01 | 6 h a week, Mon–Fri; a 10 h step from 1 Dec to 12 Dec | I open the chart | The 10 h is split across those two weeks, not all in the week of 12 Dec |
| AC-62-02 | Week of 15 Dec at 9 h | I look at it | Its bar crosses the 6 h line and says "Too full"; the table lists its new items |
| AC-62-03 | 7 tasks without hours | I look under the chart | "7 items have no hours … not in the chart" with Add hours |
| AC-62-04 | I change hours to 8 | – | "Saved" with Undo; a line says it's used across VMS |

**US-62-02 – Make it fit, safely** (Over-planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-62-05 | Two too-full weeks | I choose Spread the work | A preview of moved items (old → new) and anything that could not move, with the reason; Apply; Undo |
| AC-62-06 | Spread cannot clear a week | I choose Give me more time | A proposed later dream date, the BRD 61 confirm, then Undo |
| AC-62-07 | I choose It's fine as it is | I reach Check and add | One INFO line about the fuller weeks; nothing blocks |

**US-62-03 – Reviews that happen** (Habit builder, Several dreams)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-62-08 | A 5-month plan | I open the rhythm | "Suggested for a 5-month plan: daily check-in, weekly on Sunday, monthly on the 1st." with Use this |
| AC-62-09 | I choose Weekly on Wednesday | I read Next reviews | The next Wednesday's date |
| AC-62-10 | That rhythm saved with the plan; last weekly review last Saturday | Today on Wednesday | The weekly notice shows on Wednesday, not the next Saturday |
| AC-62-11 | Reminders off | I look at the rhythm | "Reminder emails: off · Turn on in Settings" |
| AC-62-12 | Two other dreams with Sunday reviews | I choose Review all my dreams together | One shared rhythm; Today shows one weekly review covering all three |
| AC-62-13 | Monthly on Last day | In February | The review is due on 28 or 29 Feb |
| AC-62-14 | A 360 px screen | I use step 7 | Chart scrolls in its box; table one tap away; no page-wide sideways scroll |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-62-7).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Test users who say which weeks are too full and why | Usability test | 5 of 5 |
| KPI-02 | Test users who say correctly when their next weekly review is and where it will show | Usability test | 5 of 5 |
| KPI-03 | Time to make an over-full plan fit | Usability test | Under 2 minutes for 4 of 5 users |
| KPI-04 | System Usability Scale (SUS) for step 7 | Usability test | 80 or more |
| KPI-05 | Plans added with weeks over the user's hours, without "It's fine as it is" | Database counts | 50% fewer than the baseline |
| KPI-06 | Users with more than one daily review due per day | Database counts | 50% fewer than the baseline |
| KPI-07 | V62 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users schedule as described in §1.2 |
| A-02 | Spreading an item's hours over its window is closer to real effort than counting them in the due week |
| A-03 | A shared rhythm can be stored per user and read by the review service without changing review records |

### 12.2 Constraints

- Plan rules, reminders only when on, rhythm saved with the plan (BR-62-02).
- Dates never change without preview and Apply (NFR-62-04).
- No AI; no book text in the interface.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 61 built (Dates step, fill-dates, dream date confirm); BRD 52 (Today notices, Close the day); BRD 55 (working days, Q-55-3) |
| DEP-02 | Product owner decisions D-62-1 (Q-62-2) and D-62-2 (Q-62-4) before phase 1 and phase 3 |
| DEP-03 | Five test participants and a design reviewer, phases 1 and 3; Khmer reviewer |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | D-62-1 changes load numbers users saw before | Medium | Low | CHANGELOG note; the chart explains how hours are spread (tooltip) |
| R-02 | D-62-2 hides the weekly notice for users whose rhythm has no weekly review | Medium | Medium | Fallback to the 7-day rule when no rhythm has a weekly review |
| R-03 | A shared rhythm loses per-dream reviews some users want | Low | Low | A dream can leave the shared rhythm (Q-62-3) |
| R-04 | "It's fine as it is" becomes the default answer | Medium | Low | Listed once at Check and add; Today's day load (BRD 55) shows the reality |
| R-05 | Working days differ between Today, Dates and Schedule | Low | Medium | One user preference read by all (FR-62-02) |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-62-1 | Who is the named product owner? | Needed before sign-off |
| Q-62-2 | D-62-1: spread load over each item's working window, for saved and new work? | Yes |
| Q-62-3 | Shared rhythm: can a dream leave it? | Yes, per dream |
| Q-62-4 | D-62-2: Today's weekly notice follows the rhythm, with the 7-day rule as fallback? | Yes |
| Q-62-5 | Should working days be asked here, or only in Settings? | Here and in Settings, one value |
| Q-62-6 | Rename the step to avoid confusion with Check and add (e.g. "Your weeks and reviews")? | Keep "Schedule and review"; the heading line explains it |
| Q-62-7 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's step 7 (FR-62-17); heading, hours and working days (FR-62-01, 02); D-62-1 load (FR-62-03); weekly chart, not counted (FR-62-04, 05); API load (FR-62-15, part) | Baseline, then an honest picture |
| 2 | Make it fit with Spread preview, Give me more time, I have more hours, It's fine (FR-62-06, 07); API proposals (FR-62-15, part) | Make it fit, safely |
| 3 | Rhythm rows, suggestion with reason, next reviews, other dreams and shared rhythm, reminder state, no reviews (FR-62-08 to 11, 13, 14); D-62-2 Today follows the rhythm (FR-62-12); phone (FR-62-16); second test; UAT, Khmer, docs, CHANGELOG (FR-62-17, 18) | Reviews that really happen, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
