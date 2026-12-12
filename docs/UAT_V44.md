# UAT checklist – Convert to next action (V44)

For the acceptance criteria in BRD 44.0.0 (AC-01 to AC-10). Staging with migration V115 applied; accounts
**Participant** and **Coach** (coaching the Participant's cohort). Check in English and Khmer, light and dark, desktop
and phone.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-01 | Obstacle "Statistics skills gap", type Skill, no Solution → **Add next action as a task** → Add | Title "Book one session to learn statistics skills gap", due in 7 days; the obstacle shows the action and is In progress | `nextActionSuggestion.test.ts`, `ObstaclesPage.test.tsx` (V44), `FollowUpFlowTests` | ☐ |
| AC-02 | Same dialog → **Task with steps**, 3 steps → Add; open the task | One task with a 3-item Checklist, in order; ticking updates "1 of 3 done" and the board card | `NextActionFlowTests.anObstacleBecomesATaskWithAnOrderedChecklist`, `TaskChecklist.test.tsx` | ☐ |
| AC-03 | Partner Dr Lina Chan, Waiting → **Add task** | "Follow up with Dr Lina Chan" due in 3 days; on the dashboard Next up it says "From partner: Dr Lina Chan" | `nextActionSuggestion.test.ts`, `PartnersPage.test.tsx` | ☐ |
| AC-04 | Partner page → **Log contact**: Call, 3 points, 2 ticked → Save | 2 tasks on the chosen step; the partner's last contact is today; the contact is first in the timeline; Move to Contacted applied if ticked | `NextActionFlowTests.loggingAContact…`, `ContactLogCard.test.tsx` | ☐ |
| AC-05 | Open a follow-up task | Details → Created from opens the source | BRD 42 tests | ☐ |
| AC-06 | Complete an obstacle's only open action on the Tasks board | "Is … resolved?"; Yes → root cause → the obstacle is Resolved; Not yet → no question again for 3 days | `NextActionPromptContext.test.tsx` | ☐ |
| AC-07 | A Blocked task with two open obstacles: resolve one, then the other | Still Blocked after the first; In progress after the second | `NextActionFlowTests.resolvingTheOnlyObstacle…` | ☐ |
| AC-08 | An open obstacle with no action; load the Dashboard | Its row says "No next action"; the Blocked caption says "1 with no next action"; the Insights link lists it | `NextActionFlowTests.theDashboardCounts…`, `ObstaclesPage.test.tsx` | ☐ |
| AC-09 | Coach opens the Participant's obstacles; another participant calls the convert, log and undo endpoints with the Participant's ids | No convert, log or prompt controls for the coach; 404 for the other participant (D-44-8) | `AccessControlSweepTests`, `NextActionFlowTests` | ☐ |
| AC-10 | Convert, then **Undo** in the flag within 8 seconds | The task is gone; the source is back as it was (status and previous action) | `NextActionFlowTests.undo…`, `PartnersPage.test.tsx` | ☐ |

Also check: Undo on a task already moved to In progress is refused with a clear message; logging a contact with
ticked points but no step asks for a step; archiving a contact keeps its tasks.

44.0.1 checks:

- **Actions (n)** on an obstacle with two actions lists both, newest first, with links.
- Dashboard → Insights: the obstacle rows offer **Convert**, which opens its next-action dialog; the partner rows offer
  **Create follow-up** and **Log contact**.
- Answer "Is it resolved?" three times (Yes, Not yet, Add next action) on different obstacles; each answer is in
  `follow_up_events` with the follow-up, source and task.
- Edit a follow-up task from the Tasks list: the form shows **From**.
- Log contact: type "Send the draft by Friday"; the due date fills in; change the date by hand and type more; it stays.
- Coach: the participant page shows **Next actions** with counts and follow-ups, and no buttons.

Khmer: review the 76 drafts in `docs/km-review-v44.csv`, above all the suggestion templates.
