# Usability test – Build my plan (V53)

FR-53-22. Five people, **before** (the V52 builder) and **after** (V53). One moderator and one note taker. About 30
minutes per session. Tasks 1–4 run on a laptop and task 5 on a phone (360–400 px). Participants think aloud. Give no
help unless a participant is stuck for 2 minutes; record that as a failure.

> **Before round:** V53 is already built in the code. Run the before round on a build of commit `4fc025a` (V52), on a
> test server or locally, with the same data. Do not run it on V53 screens.

## 1. Participants

- Five people who have a dream they want to plan for (A-01).
- At least two who read Khmer first. At least one who uses a screen reader or the keyboard only, if available.
- At least two who use the builder without AI (no AI consent).
- None of them built or tested Build my plan.

## 2. Test data

Account **Planner**, reset before each session:

- Dream **D-001 Own a home** (Finance), with a why and a success line but no target date, and no goals.
- Two partners: **Sokha** (Financial) and **Dara** (Mentor).
- A chain check taken 10 days ago, with Persistence as the weakest chain.
- AI consent on for three participants and off for two.

## 3. Tasks

| # | Task (read to the participant) | Success | Measures |
| --- | --- | --- | --- |
| 1 | "Build a plan for 'Own a home' with two goals and three steps each. Use the suggestions if you see them." | 2 goals and 6 steps in the draft | Time (KPI-01), errors |
| 2 | "Stop. Tell me which stage you are in, and what is still left to do." | Correct stage and what is left (KPI-02) | Answer correct yes/no |
| 3 | "The app says something needs fixing. Find it and fix it." | The problem is fixed from Things to fix or Check and add | Time, taps |
| 4 | "Accept the suggested steps you are happy with. Then add the plan and open the plan checklist." | Plan added; checklist open | Time, errors |
| 5 | (On a phone, a new draft started on the laptop) "You started a plan on your laptop. Finish it on your phone." | Plan added on the phone; no typed work lost (KPI-03) | Time, lost work |

Target: tasks 1–4 under 15 minutes for 4 of 5 users with AI, and under 25 minutes without AI (KPI-01).

## 4. After the tasks

- System Usability Scale (10 questions) for Build my plan (KPI-04, target 75 or more).
- Three questions: "What was hardest?", "Did you ever feel lost?", "Did you trust what you added?"

## 5. Results

| Measure | Before (V52) | After (V53) | Target |
| --- | --- | --- | --- |
| KPI-01 time, with AI (median) | | | < 15 min, 4 of 5 |
| KPI-01 time, without AI (median) | | | < 25 min, 4 of 5 |
| KPI-02 says stage and what is left | / 5 | / 5 | 5 of 5 |
| KPI-03 users who lost typed work | | | 0 |
| KPI-04 SUS (mean) | | | ≥ 75 |
| Task 3 success | / 5 | / 5 | |
| Task 5 success | / 5 | / 5 | |

KPI-05 (abandoned drafts) and KPI-06 (checklist items open after a week) come from database counts. Take the baseline
before release and measure again after 8 weeks.

Notes and issues found:

-
