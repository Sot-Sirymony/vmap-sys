# Usability test – Build my plan, step 2: Inner blockers (V57)

FR-57-18. Five people, **before** (the inner blockers panel at the end of Your dream, as left by BRD 53 and 56) and
**after** (V57). One moderator, one note taker and a design reviewer for tone. About 20 minutes per session, on a phone
(360–400 px) for tasks 1 and 3, a laptop for the rest. Think aloud. No help unless a participant is stuck for 2
minutes (record it as a failure).

> **Before round:** V57 is already built in the code. Run the before round on a build of commit `270992c` (V56), on a
> test server or locally, with the same data. Do not run it on V57 screens.

## 1. Participants

- Five people who have a dream they want to plan.
- At least two who read Khmer first; at least one who uses a screen reader or keyboard only, if available.
- None who built or tested Build my plan.

## 2. Test data

Account **Planner**, reset before each session. Vision area **Health**.

- Dream **D-020 Run a 10 km race**: why, success and date clear. No chain check yet. No inner blockers. Two habits on
  Today already.
- Account **Planner-Back**: the same dream, a chain check taken 20 days ago (Giving up too soon 2, others 4) and one
  active blocker "Stopping when progress is slow" for this dream.

## 3. Tasks

| # | Task (read to the participant) | Success | Measures |
| --- | --- | --- | --- |
| 1 | "Find out what might hold you back on this dream. Tell me why the app named it." | Check taken and result read in the step; a correct reason given | Left the builder? (KPI-01), reason (KPI-02), time |
| 2 | "Save one blocker with a practice for this dream." | A blocker saved for D-020 | Time, taps, errors |
| 3 | "Make that practice a daily habit." | Habit added (third habit) | Taps |
| 4 | "Skip this step, then find it again." | Skipped mark seen; step reopened from the stepper | Time, errors |
| 5 | On **Planner-Back**: "You looked at this last week. Move on to goals." | Goals opened | Time (KPI-06: under 10 s) |

After each task: "How did this feel?" from 1 (bad) to 5 (good) (KPI-03).

## 4. After the tasks

- System Usability Scale (10 questions) for the step (KPI-04).
- "Who can see what you wrote here?" (checks the privacy line).
- "Did any words feel like a judgement of you?" (tone, D-31-7).

## 5. Report

One table per round: task success, time, taps, feel score, SUS, quotes. Compare before and after; list each problem
with its severity (1 cosmetic to 4 blocks the task) and the fix proposed.
