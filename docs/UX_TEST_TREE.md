# Usability test – Vision Map Tree (BRD 47, FR-47-20)

A short, moderated test of the Tree view of one dream with five people. It is run twice:

- **Round 1 (baseline):** on the Tree as it was before V47 (release 46.0.0). Run it on a build of commit `f420c2f`
  or earlier, so the result is a true baseline (BR-47-03).
- **Round 2:** on V47 (this release).

Both rounds use the same script, tasks and data, so the results can be set side by side. The design reviewer
moderates. Treat the results as direction, not proof: five people show the big problems, not small differences.

## 1. Who takes part

| | |
| --- | --- |
| Number | 5 people per round. A person may take part in both rounds only if at least 4 weeks apart |
| Profile | The **Planner** persona (BRD 47 A-01): plans their own dreams; has used the Vision Map at most twice |
| Device | 4 on a laptop (1280 px or wider), 1 on a phone (360–412 px wide) |
| Language | At least 1 person in Khmer |
| Consent | Verbal consent to take notes and time tasks; no screen recording without written consent |

## 2. Test data

Each person gets a fresh test account with one dream, **"Open a community clinic"**, holding about **200 rows**
(load it with the seed script or by hand):

- **5 goals**, each with **5 steps**; most steps have **6 to 8 tasks**.
- Goal 3 **"Prepare the building"**, step 2 **"Choose the venue"** holds the task **"Book the venue"** (code noted on
  the moderator's sheet).
- Step **"Hire the staff"** under goal 4 has **no tasks** (for task 2).
- **4 tasks are overdue** and **2 are Blocked**, spread across three goals (for task 3).
- Task **"Order the chairs"** is In Progress (for task 4).
- Two finished tasks, **"Print the old flyer"** and **"Call the old printer"**, are no longer needed (for task 5).
- Goal 2 **"Raise the money"** has steps at 0%, 50% and 100% (for task 6).

Open the dream's Tree before the person sits down, with every branch folded except the dream.

## 3. Script

Say: "We are testing the app, not you. Please think aloud. There are no wrong answers." Do not help unless the
person is stuck for 2 minutes; then note **assisted** and give the smallest hint.

| Task | What you say | Success means | Measures |
| --- | --- | --- | --- |
| T1 Find | "Find the task about booking the venue and open its details." | The task's details are open | Success, **time (KPI-01)**, wrong turns |
| T2 Add five | "The step 'Hire the staff' needs these five tasks." Hand over a note with five lines, and a copy in the clipboard | Five tasks under the step with an owner and a date | Success, **actions (KPI-02)**, time |
| T3 Late and blocked | "Show me everything in this plan that is late or blocked." | The person points to all 4 late and 2 blocked tasks | **Found all six (KPI-03)**, time |
| T4 Status | "You finished 'Order the chairs'. Record that." | The task is Completed; the person says how they know it saved | Success, time, sure it saved (1–5) |
| T5 Archive two | "'Print the old flyer' and 'Call the old printer' are no longer needed. Remove them, so you could bring them back later." | Both archived | Success, time, clicks |
| T6 Progress | "How far along is 'Raise the money', and why?" | Says 50% and that it comes from its steps | Success, says the reason unprompted |

After the tasks, hand over the **System Usability Scale** (SUS, 10 questions, standard wording, in the person's
language) and score it the usual way (0–100). Then ask:

1. "The Tree feels cluttered." Agree 1–5 (1 = disagree, 5 = agree) (**KPI-05**).
2. What was the hardest moment?
3. Was anything worded in a way you did not understand? (Note any English seen in a Khmer session.)

## 4. What to record

For each person and task: success (yes / assisted / no), time in seconds, actions for T2 (each click, key press that
changes something, and paste counts as one), and notes. Never write a person's name; use P1 to P5.

### Round 1 – baseline (46.0.0)

Date: ____ · Moderator: ____ · Build: ____

| Person | Device / language | T1 (time) | T2 (actions) | T3 (found) | T4 | T5 | T6 | SUS | Clutter |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | | | | | | | | | |
| P2 | | | | | | | | | |
| P3 | | | | | | | | | |
| P4 | | | | | | | | | |
| P5 | | | | | | | | | |

### Round 2 – V47

Date: ____ · Moderator: ____ · Build: ____

| Person | Device / language | T1 (time) | T2 (actions) | T3 (found) | T4 | T5 | T6 | SUS | Clutter |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | | | | | | | | | |
| P2 | | | | | | | | | |
| P3 | | | | | | | | | |
| P4 | | | | | | | | | |
| P5 | | | | | | | | | |

## 5. Results side by side

| KPI (BRD 47 §11) | Proposed target | Round 1 | Round 2 |
| --- | --- | --- | --- |
| KPI-01 Time to find a named task in a 200-row plan | Under 15 s for 4 of 5 | | |
| KPI-02 Actions to add 5 tasks to a step | 4 or fewer (today about 20) | | |
| KPI-03 Users who find every late and blocked task | 5 of 5 | | |
| KPI-04 SUS, mean | 75 or more | | |
| KPI-05 "The Tree feels cluttered", mean | 2 or lower | | |
| T4: sure the change saved (1–5), mean | Watch | | |

Top 3 problems seen in round 2, with what to change: ____

Confirm or adjust the KPI targets with the product owner after round 1 (Q-47-4).
