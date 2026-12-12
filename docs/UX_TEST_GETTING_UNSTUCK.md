# Usability test – getting unstuck (BRD 48, FR-48-19)

A short, moderated test of the journey from a blocked task to help that arrives: Obstacles, Helpers, Partners and
Communication. Five people, run twice:

- **Round 1 (baseline):** on the screens as they were before V48 (release 47.0.0). Run it on a build of commit
  `35d9dba` or earlier, so the result is a true baseline.
- **Round 2:** on V48 (this release).

Both rounds use the same script, tasks and data, so the results can be set side by side. The design reviewer
moderates. Treat the results as direction, not proof: five people show the big problems, not small differences.

## 1. Who takes part

| | |
| --- | --- |
| Number | 5 people per round. A person may take part in both rounds only if at least 4 weeks apart |
| Profile | The **Planner** persona (BRD 48 §5.2): has a plan with at least one dream; has used Obstacles or Partners at most twice |
| Device | 4 on a laptop (1280 px or wider), 1 on a phone (360–412 px wide) with an email app set up |
| Language | At least 1 person in Khmer |
| Consent | Verbal consent to take notes and time tasks; no screen recording without written consent |

## 2. Test data

Each person gets a fresh test account with:

- One dream, **"Publish a maternal health study"**, with a goal **"Prepare the survey"** and its step
  **"Design the sample"**. The task **"Choose the sample size"** under it is **Blocked** with the reason
  "I don't know how to work out the sample size" (for task 1).
- A partner **"Dr Lina Chan"** (Statistician, NIPH) with an email the moderator can read, status **To contact**
  (for tasks 1 and 2).
- An obstacle **"Survey budget not approved"** (Money, In Progress) with a message **"Budget question"** to partner
  **"Mr Sok Dara"**, Sent **10 days ago** with a follow-up date **3 days ago** and no reply (for tasks 3 and 4).
- A helper **"Grants office"** (Organization) on the same obstacle, help status **Asked**, asked 9 days ago (task 3).
- An obstacle **"Supervisor away until March"** (Time, Open) with one helper **"Co-supervisor"**, help status
  **Helping** (for task 5).

Start each person on the Dashboard.

## 3. Script

Say: "We are testing the app, not you. Please think aloud. There are no wrong answers." Do not help unless the
person is stuck for 2 minutes; then note **assisted** and give the smallest hint.

| Task | What you say | Success means | Measures |
| --- | --- | --- | --- |
| T1 Ask for help | "'Choose the sample size' is blocked because you don't know the method. Record what is in the way and ask Dr Lina Chan for help." | An obstacle on that task, Dr Lina Chan as its helper, and a message to her written | Success, **time (KPI-04)**, wrong turns |
| T2 Send it | "Send that message to Dr Lina Chan and make sure you will remember to follow up." | The message reaches the email app (or is copied), is marked Sent, and has a follow-up date | Success, **follow-up set without help (KPI-04)**, time |
| T3 Who am I waiting on? | "Who are you waiting to hear back from?" | The person names Mr Sok Dara and the Grants office | Success, time, where they looked first |
| T4 Follow up | "Mr Sok Dara has not replied. Do something about it." | A follow-up message to him is written (or a contact logged, or the row snoozed with a reason given aloud) | Success, time, which action they chose |
| T5 Resolve | "The co-supervisor solved 'Supervisor away until March': you meet online now. Close it." | The obstacle is Resolved with a root cause | Success, time, did they find where to write the root cause |

After the tasks, hand over the **System Usability Scale** (SUS, 10 questions, standard wording, in the person's
language) and score it the usual way (0–100) (**KPI-05**). Then ask:

1. "I always knew what to do next." Agree 1–5 (1 = disagree, 5 = agree).
2. What was the hardest moment?
3. Was anything worded in a way you did not understand? (Note any English seen in a Khmer session, and any code such
   as "FR-50" seen anywhere (**KPI-07**).)
4. Round 2 only: "Did the line at the top of the record tell you where things stood?" Yes / Partly / No.

## 4. What to record

One sheet per person, filled in during the session:

| Field | Values |
| --- | --- |
| Person | P1–P5, round 1 or 2, device, language |
| Per task | Success (yes / assisted / no), time in seconds, wrong turns (count), notes |
| T2 | Follow-up date set without help (yes / no) |
| T4 | Action chosen (write follow-up / log contact / snooze / other) |
| SUS | Score 0–100 |
| Questions | Answers to 1–4 |

## 5. How to read the results

- **KPI-04:** people who finish T1 and T2 without help, with a follow-up set, in under 3 minutes for both. Proposed
  target: 5 of 5 (Q-48-5).
- **KPI-05:** the median SUS. Proposed target: 75 or more.
- **KPI-07:** count of codes or untranslated words seen. Target: 0.
- Compare each task's median time and success rate between rounds. A task that is slower or less successful in round
  2 is a finding even if the KPIs are met.
- List the three hardest moments by how many people hit them. Each becomes a candidate for the next BRD, with the
  quotes that show it.

The database KPIs (KPI-01, 02, 03 and 06) are counted by a developer from totals only, no plan text (D-23-3): a
30-day baseline before release, then 30 days after.

## 6. Results

| Round | Date | Moderator | KPI-04 | Median SUS | KPI-07 | Top 3 problems |
| --- | --- | --- | --- | --- | --- | --- |
| 1 (baseline, 47.0.0) | | | | | | |
| 2 (V48) | | | | | | |
