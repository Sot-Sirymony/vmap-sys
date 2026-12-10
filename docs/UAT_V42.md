# UAT checklist – Follow-up actions (V42)

For the BRD 42.0.2 acceptance criteria (FUC-01 to FUC-09). Use a staging server with migration V114 applied and two
accounts, **Participant** and **Coach** (coaching the Participant's cohort). Before the migration, give the Participant
one helper action, one partner action and one message action (V38.9 / V38.10).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| FUC-01 | Obstacle with no helpers, on a step: **•••** → **Add next action as a task** → Save; complete the task on the Tasks board | The title starts from the Solution; the task is on the obstacle's step; the obstacle is In progress; on completion a flag asks "Is the obstacle … resolved?" and **Review obstacle** opens it; the obstacle stays In progress until you resolve it | `FollowUpFlowTests.anObstacleGetsATask…`, `ObstaclesPage.test.tsx` (V42), `FollowUpSource.test.tsx` | ☐ |
| FUC-02 | Message with a task: try **Add task** while it is open; complete it; **Add task** again; then try a third while the second is open | Add task is hidden while open; after completion a second task can be added; the message goes Draft → Sent → Followed up; a third is refused while the second is open | `FollowUpFlowTests.aMessageGetsASecondFollowUp…`, `PlanActionFlowTests` | ☐ |
| FUC-03 | Open the helper, partner and message that had actions before V114; move each task | Each still shows its action and its status still follows | `HelperActionFlowTests`, `PlanActionFlowTests`, V114 copy | ☐ |
| FUC-04 | Message with a follow-up date next week → **Add task**; Get help to step 4 with the box ticked → **Save message** | The task's due date is the follow-up date; Get help's summary lists "Follow-up task: Follow up: …, due …" and the task exists on the obstacle's step | `GetHelpDialog.test.tsx`, `FollowUpSource.test.tsx` | ☐ |
| FUC-05 | Tasks board and list; open the task's record detail | A source icon with "From message: …" in its tooltip, linking to the source; Details → **Created from** shows the same | `FollowUpSource.test.tsx`, `RecordDetail` | ☐ |
| FUC-06 | Archive the source; archive the task | The task shows the source with "(archived)"; archiving the task lets the source get a new action | `FollowUpFlowTests.archivingTheTaskFreesTheSource…` | ☐ |
| FUC-07 | Coach views the Participant; another participant calls `GET /api/v1/follow-ups?sourceType=OBSTACLE&sourceId=<id>` | The coach sees no Add buttons; the other participant gets 404 and an empty list for their own call | `FollowUpFlowTests.archivingTheTaskFreesTheSource…` | ☐ |
| FUC-08 | Export to Excel; import the file into a fresh account | Tasks and Steps sheets end with a Source column ("Obstacle: …"); the import creates no follow-up links | `FollowUpFlowTests.theExcelExportShowsWhatEachFollowUpActsOn` | ☐ |
| FUC-09 | CI | Backend `mvn verify` (coverage ≥ 94%), Sonar gate, frontend build and tests pass | CI | ☐ |

Also check: **Tasks → Filters → Follow-ups only** shows only linked tasks; **Today → Follow-ups due** lists open
follow-ups due within three days; an item refuses an 11th action; a closed obstacle offers no Add next action.

Khmer: review the 19 drafts in `docs/km-review-v42.csv`.
