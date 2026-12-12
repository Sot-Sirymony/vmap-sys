# Usability test – Streamline (BRD 46, FR-46-21)

A short, moderated test of the Streamline review with five people. It is run twice:

- **Round 1 (baseline):** on the screens as they were before V46 (release 45.0.0). Run it on a build of commit
  `ad9704e` or earlier, so the result is a true baseline (BR-46-03).
- **Round 2:** on V46, after the phone layout ships (phase 3).

Both rounds use the same script, tasks and data, so the results can be set side by side (AC-46-18). The design
reviewer moderates (A-02). Treat the results as direction; the Streamline report is the evidence (R-05).

## 1. Who takes part

| | |
| --- | --- |
| Number | 5 people per round. A person may take part in both rounds only if at least 4 weeks apart |
| Profile | The **Planner** persona: plans their own goals, has not used Streamline more than once |
| Device | 4 on a laptop, 1 on a phone (360–412 px wide) |
| Language | At least 1 person in Khmer |
| Consent | Verbal consent to take notes and time tasks; no screen recording without written consent |

## 2. Test data

Each person gets a fresh test account with this plan (load it with the seed script or by hand):

- Goal **G-001 "Save a deposit"** with **4 steps** and **20 open tasks** (5 per step). Two tasks have the same title
  ("Call the bank"). Three tasks are finished, with start and finish dates, so stage 4 has numbers.
- Goal **G-002 "Learn to cook"** with 2 steps and 4 tasks, none finished (for task 4).
- One partner, **Dara Sok**.

## 3. Script

Say: "We are testing the app, not you. Please think aloud. There are no wrong answers." Do not help unless the
person is stuck for 2 minutes; then note **assisted** and give the smallest hint.

| Task | What you say | Success means | Measures |
| --- | --- | --- | --- |
| T1 Start | "You feel G-001 has too much in it. Use the app to trim it." | A review of G-001 is open at stage 1 | Success, time, wrong starts |
| T2 Stage 1 | "Go through the first stage for every item. You asked for most of it yourself; Dara asked for the bank calls." | Stage 1 done; the bank calls name Dara Sok | Success, **time (KPI-03)**, refused "Done" presses |
| T3 Stop and come back | "You have to leave now. Come back to this later and carry on." | Back at the open review from the Streamline page | Success, time, clicks |
| T4 Wrong start | "Oops — you meant to look at G-002, not start a review of it. Undo that." | Round 1: abandoned; Round 2: cancelled (the review is gone from the list) | Success, time, what they think happened |
| T5 Finish | "Finish the review. Skip any stage you think you don't need." | Review completed; the person can say what to do next | Success, time, says next step unprompted |

After the tasks, hand over the **System Usability Scale** (SUS, 10 questions, standard wording, in the person's
language). Score it the usual way (0–100).

Then ask:

1. What was the hardest moment?
2. Was anything worded in a way you did not understand?
3. On a scale of 1–5, how sure were you that your answers were saved?

## 4. What to record

For each person and task: success (yes / assisted / no), time in seconds, refused "Done" presses, and notes. Use
the tables below, one per round. Never write a person's name; use P1 to P5.

### Round 1 – baseline (45.0.0)

Date: ____ · Moderator: ____ · Build: ____

| Person | Device / language | T1 | T2 (time) | T3 | T4 | T5 | Refused Done | SUS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | | | | | | | | |
| P2 | | | | | | | | |
| P3 | | | | | | | | |
| P4 | | | | | | | | |
| P5 | | | | | | | | |

### Round 2 – V46

Date: ____ · Moderator: ____ · Build: ____

| Person | Device / language | T1 | T2 (time) | T3 | T4 | T5 | Refused Done | SUS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | | | | | | | | |
| P2 | | | | | | | | |
| P3 | | | | | | | | |
| P4 | | | | | | | | |
| P5 | | | | | | | | |

## 5. Results side by side (AC-46-18)

| KPI (BRD 46 §11) | Proposed target | Round 1 | Round 2 |
| --- | --- | --- | --- |
| KPI-03 Stage 1 time for a 20-item step | Under 5 min for 4 of 5 | | |
| KPI-06 Finish a first review without help (T1–T5 all "yes") | 5 of 5 | | |
| KPI-07 SUS, mean | 75 or more | | |
| Refused "Done" presses per person | Watch | | |
| T4: understood the review was gone (not "abandoned") | Watch | | |

Top 3 problems seen in round 2, with what to change: ____

Confirm or adjust the KPI targets with the product owner after round 1 (Q-46-4).
