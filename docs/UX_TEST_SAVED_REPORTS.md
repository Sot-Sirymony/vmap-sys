# Usability test – Saved reports (V51)

FR-51-21. Five Planners, **before** (V50 screens) and **after** (V51). One moderator, one note taker. About 30 minutes
per session on a laptop; task 2 again on a phone (360 px). Think aloud. No help unless a participant is stuck for 2
minutes (record it as a failure).

> **Before round:** V51 is already built in the code. Run the before round on a build of commit `c57ec24` (V50), on a
> test server or locally, with the same data. Do not run it on V51 screens.

## 1. Participants

- Five people who write a monthly (or weekly) report on their plan for a manager, sponsor, mentor or coach.
- At least two who read Khmer first; at least one who uses a screen reader or keyboard only, if available.
- None who built or tested the reports.

## 2. Test data

Account **Planner**, prepared before each session (same data before and after):

- Dream **D-002 Publish a study** with 12 goals: 8 on track, 3 at risk, 1 off track.
- Six monthly reports on D-002, each made with **New report from this** from the one before: five final (July to
  November) and this month's in progress with empty commentary.
- November's report: shared by a link (3 views) and with the coach. October's: a link that was stopped.
- A coach in an active cohort.

## 3. Tasks

| # | Task (read to the participant) | Success | Measures |
| --- | --- | --- | --- |
| 1 | "Write this month's commentary for D-002, with help from the app, and finalise it." | Four sections written or suggested; finalised (KPI-01) | Time, errors, help asked |
| 2 | "Share this month's report with your manager for 30 days, and with your coach." | Link made with 30 days; coach share on | Time, correct, did they read the once-only warning |
| 3 | "Who can see last month's report right now?" | "Anyone with the link, and my coach" (KPI-03) | Correct (y/n), where they looked |
| 4 | "Find the report for August and tell me how overall progress moved from then until November." | Right report found; progress change stated (KPI-04) | Time (target under 1 minute), correct |
| 5 | (The moderator turns the network off during typing) "Keep writing, then make sure nothing is lost." | No text lost; save recovered (KPI-02) | Lost text (y/n), what they did |

After the tasks: System Usability Scale (SUS, 10 questions) for saved reports (KPI-05), then three questions:
"What was hardest?", "What surprised you?", "What would you change first?".

## 4. Recording results

For each participant and task: time, success, errors, help, quotes. Compare before and after against the proposed
targets in BRD 51 §11 (KPI-01 under 8 minutes for 4 of 5; KPI-02 0 users lose text; KPI-03 5 of 5; KPI-04 5 of 5
within 1 minute; KPI-05 SUS 75 or more). Q-51-5: confirm or change the targets after the before round.

| Participant | Round | T1 (time) | T2 | T3 | T4 (time) | T5 | SUS | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | before | | | | | | | |
| P1 | after | | | | | | | |
| P2 | before | | | | | | | |
| P2 | after | | | | | | | |
| P3 | before | | | | | | | |
| P3 | after | | | | | | | |
| P4 | before | | | | | | | |
| P4 | after | | | | | | | |
| P5 | before | | | | | | | |
| P5 | after | | | | | | | |

## 5. Database counts (KPI-06)

A developer counts totals only (no plan text, D-23-3), before release and 30 days after:

- Final reports finalised with empty commentary:
  `select count(*) from management_reports where status = 'FINAL' and highlights is null and risks is null and decisions_needed is null and not nothing_needed and next_focus is null and (goal_notes is null or goal_notes = '{}');`
- All final reports in the same window: `select count(*) from management_reports where status = 'FINAL';`
