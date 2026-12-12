# Usability test – Vision Map Timeline (BRD 49, FR-49-18)

A short, moderated test of the Timeline: reading it, finding what is late or undated, and changing dates. Five people,
run twice:

- **Round 1 (baseline):** on the Timeline as it was before V49 (release 48.0.0). Run it on a build of commit
  `35c9d76` or earlier, so the result is a true baseline.
- **Round 2:** on V49 (this release).

Both rounds use the same script, tasks and data, so the results can be set side by side. The design reviewer
moderates. Treat the results as direction, not proof: five people show the big problems, not small differences.

## 1. Who takes part

| | |
| --- | --- |
| Number | 5 people per round. A person may take part in both rounds only if at least 4 weeks apart |
| Profile | The **Planner** persona (BRD 49 §5.2): has a plan with at least one dream; has opened the Timeline at most twice |
| Device | 4 on a laptop (1280 px or wider), 1 on a phone (360–412 px wide) |
| Language | At least 1 person in Khmer |
| Consent | Verbal consent to take notes and time tasks; no screen recording without written consent |

## 2. Test data

Each person gets a fresh test account with one dream, **"Publish a maternal health study"** (target date six months
ahead), holding:

- A goal **"Prepare the survey"** ending at the end of next month, with steps:
  - **"Design the sample"**: its own end date, and two tasks; one of them, **"Choose the sample size"**, was due
    **4 days ago** (late) (for task 2).
  - **"Write the questionnaire"**: no date of its own, so its end is worked out from its last task (a **dashed** end)
    (for task 3).
  - **"Pilot the questionnaire"**: ends **6 days after** its goal ends (a **hatched** part) (for tasks 2 and 3).
- A goal **"Get ethics approval"** with three steps and **no dates at all** (for task 4).
- Four tasks due this month, two of them this week (for task 1).
- A task **"Book the venue"**, due in 5 days, to move (for task 5).

Start each person on the dream's map (Tree view).

## 3. Script

Say: "We are testing the app, not you. Please think aloud. There are no wrong answers." Do not help unless the
person is stuck for 2 minutes; then note **assisted** and give the smallest hint.

| Task | What you say | Success means | Measures |
| --- | --- | --- | --- |
| T1 This month | "Open the timeline. What is due this month?" | Names the four tasks due this month | Success, time, wrong turns |
| T2 Everything late | "List everything in this dream that is late or cannot work as planned." | Names "Choose the sample size" (late) and "Pilot the questionnaire" (ends after its goal) | Success, **time (KPI-02)**, where they looked |
| T3 Read the bars | Point at "Write the questionnaire" and "Pilot the questionnaire": "What do the dashed end and the striped part mean?" | Both explained correctly, **without opening the legend** | **Correct without legend (KPI-01)**, legend opened (yes / no) |
| T4 Undated | "The steps of 'Get ethics approval' are not on the calendar. Give three of them a date." | Three steps have a target date and appear on the chart | Success, time, left the Timeline (yes / no) |
| T5 Move and undo | "'Book the venue' must move a week later. Do it, then undo it." | The task is a week later, then back where it was | Success, time, found how to change dates (yes / no) |

After the tasks, hand over the **System Usability Scale** (SUS, 10 questions, standard wording, in the person's
language) and score it the usual way (0–100) (**KPI-03**). Then ask:

1. "I could tell what the colours and marks meant." Agree 1–5 (1 = disagree, 5 = agree).
2. What was the hardest moment?
3. Was anything worded in a way you did not understand? Note any English seen in a Khmer session, and any date shown
   as 2026-12-20 instead of in words (**KPI-06**).
4. Round 2 only: "Did Date problems help you find what to fix?" Yes / Partly / No / Did not see it.

## 4. What to record

One sheet per person, filled in during the session:

| Field | Values |
| --- | --- |
| Person | P1–P5, round 1 or 2, device, language |
| Per task | Success (yes / assisted / no), time in seconds, wrong turns (count), notes |
| T3 | Dashed explained (yes / no), hatched explained (yes / no), legend opened (yes / no) |
| T4 | Left the Timeline to add dates (yes / no) |
| T5 | How the date was changed (drag / drawer / Date problems / other) |
| SUS | Score 0–100 |
| Questions | Answers to 1–4 |

## 5. How to read the results

- **KPI-01:** people who explain both the dashed and the hatched bar without the legend. Proposed target: 5 of 5
  (Q-49-5).
- **KPI-02:** time to list everything late in T2. Proposed target: under 20 seconds for 4 of 5 people.
- **KPI-03:** the median SUS. Proposed target: 75 or more.
- **KPI-06:** raw dates or untranslated words seen. Target: 0 (also checked by the automated tests).
- Compare each task's median time and success rate between rounds. A task that is slower or less successful in round
  2 is a finding even if the KPIs are met.
- List the three hardest moments by how many people hit them. Each becomes a candidate for the next BRD, with the
  quotes that show it.

The database KPIs (KPI-04, share of open steps and tasks with no date; KPI-05, open items ending after their parent)
are counted by a developer from totals only, no plan text (D-23-3): a 30-day baseline before release, then 60 days
after.

## 6. Results

| Round | Date | Moderator | KPI-01 | KPI-02 | Median SUS | KPI-06 | Top 3 problems |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 (baseline, 48.0.0) | | | | | | | |
| 2 (V49) | | | | | | | |
