# Usability test – Management Report (V50)

FR-50-17. Five Planners, before phase 1 (today's report, V49) and after phase 3 (V50). One moderator, one note taker.
Each session takes about 30 minutes, on a laptop; one task again on a phone. Think aloud. No help unless a participant
is stuck for 2 minutes (record it as a failure).

## 1. Participants

- Five people who track a plan and report to someone (manager, sponsor, mentor or coach) at least monthly.
- At least two who read Khmer first; at least one who uses a screen reader or keyboard only, if available.
- None who built or tested the report.

## 2. Test data

Account **Planner**, prepared before each session (same data before and after):

- Dream **D-002 Publish a study** with 6 goals: 3 on track, 2 at risk, 1 off track (a blocked task with a critical
  money blocker).
- A final report on D-002 from last month (English; sections Commentary, Goal health, What changed) with one highlight.
- 4 overdue tasks, 2 blocked tasks, 3 open blockers; 1 blocker with no helper.
- A coach in an active cohort.
- The reminder set to monthly and due today.

A second **Manager** (no account) opens a share link on a second laptop for task 5.

## 3. Tasks

| # | Task (read to the participant) | Success | Measures |
| --- | --- | --- | --- |
| 1 | "In one or two sentences, tell me how your plan is doing." | Names the health split and the overdue work correctly | Time, correct (y/n), where they looked |
| 2 | "What got worse since last month?" | Names the off-track goal and the moved due date | Time, correct, steps |
| 3 | "Your manager wants this month's report as a PDF, with one comment from you. Send it." | A final report's PDF downloaded with a comment (KPI-01) | Time from start to file, errors, help asked |
| 4 | "Share a link with your manager, and check what they will see before you send it." | Link made; participant can say which sections the manager sees | Time, correct, did they preview |
| 5 | (Manager) "Read this report. How is it going? What got worse? What does the person need from you?" | All three answered within 2 minutes (KPI-02) | Time, answers correct |
| 6 | (Phone, 360 px) "Before a meeting, check how your plan is doing." | Health and overdue found with no sideways scroll | Time, issues |

After the tasks: System Usability Scale (SUS, 10 questions) for the report (KPI-03), then three questions:
"What was hardest?", "What surprised you?", "What would you change first?".

## 4. Recording results

For each participant and task: time, success, errors, help, quotes. Totals per task. Compare before and after against
the proposed targets in BRD 50 §11 (KPI-01 under 4 minutes for 4 of 5; KPI-02 5 of 5 within 2 minutes; KPI-03 SUS 75
or more). Q-50-5: confirm or change the targets after the before round.

| Participant | Round | T1 | T2 | T3 (time) | T4 | T5 | T6 | SUS | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | before | | | | | | | | |
| P1 | after | | | | | | | | |
| P2 | before | | | | | | | | |
| P2 | after | | | | | | | | |
| P3 | before | | | | | | | | |
| P3 | after | | | | | | | | |
| P4 | before | | | | | | | | |
| P4 | after | | | | | | | | |
| P5 | before | | | | | | | | |
| P5 | after | | | | | | | | |

## 5. Database counts (KPI-04, KPI-05)

A developer counts totals only (no plan text, D-23-3), before release and 30 days after:

- Reports in progress older than 30 days: `select count(*) from management_reports where status = 'DRAFT' and created_at < now() - interval '30 days';`
- Final reports exported or shared at least once, out of all final reports (`report_exports`, `report_share_links`,
  `report_coach_shares`).
