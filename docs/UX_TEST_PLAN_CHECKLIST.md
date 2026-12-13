# Usability test – Plan checklist (V54)

FR-54-18. Five people, **before** (V53 checklist) and **after** (V54). One moderator, one note taker. About 20 minutes
per session: tasks 1–4 on a laptop, task 5 on a phone (360–400 px). Think aloud. No help unless a participant is stuck
for 2 minutes (record it as a failure).

> **Before round:** V54 is already built in the code. Run the before round on a build of commit `c590e09` (V53), on a
> test server or locally, with the same data. Do not run it on V54 screens.

## 1. Participants

- Five people with 2 to 6 dreams who plan one at a time (A-01).
- At least two who read Khmer first; at least one who uses a screen reader or keyboard only, if available.
- None who built or tested the Plan checklist.

## 2. Test data

Account **Planner**, reset before each session:

- **D-001 Own a home**: statement written, 3 goals, one goal (**Save a deposit**) without steps, 2 steps without a date,
  no partner, no obstacle. One goal (**Check my credit**) Completed.
- **D-002 Run a marathon**: core plan complete.
- **D-003 Learn Khmer cooking**: statement only, changed most recently of the dreams that are not ready.

## 3. Tasks

| # | Task (read to the participant) | Success | Measures |
| --- | --- | --- | --- |
| 1 | "Open the plan checklist for 'Own a home'. How complete is it, and what should you do next?" | Correct count and next action within 15 s (KPI-01) | Seconds |
| 2 | "Find the goal that has no steps yet, and add a step to it." | Reaches the goal in 2 taps or fewer (KPI-02) | Taps, time |
| 3 | "This plan needs no extra people. Tell the checklist. Then change your mind." | Nothing needed set, then Change | Time, errors |
| 4 | "Which of your dreams needs the most work?" | Names D-003 within 30 s (KPI-03) | Seconds |
| 5 | (Phone) "You finished 'Check my credit'. Record it as a milestone." | Milestone added from the suggestion | Time, errors |

## 4. After the tasks

- System Usability Scale for the Plan checklist (KPI-04, target 80 or more).
- "Was anything on the page unclear?" "Did any row feel like it asked you to invent something?"

## 5. Results

| Measure | Before (V53) | After (V54) | Target |
| --- | --- | --- | --- |
| KPI-01 says how complete and what next within 15 s | / 5 | / 5 | 5 of 5 |
| KPI-02 reaches the missing item in ≤ 2 taps | / 5 | / 5 | 5 of 5 |
| KPI-03 finds the dream that needs most work in 30 s | / 5 | / 5 | 5 of 5 |
| KPI-04 SUS (mean) | | | ≥ 80 |
| Task 3 success | / 5 | / 5 | |
| Task 5 success | / 5 | / 5 | |

KPI-05 (dreams with a complete core plan) and KPI-06 (obstacles or partners archived unused within 7 days) are database
counts. Take the baseline before release and measure again after 8 weeks.

Notes and issues found:

-
