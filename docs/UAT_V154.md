# UAT checklist — V154 (less work for each save and each call)

[BRD 154](BRD%20Sprint%202/BRD_VMS_v154.md). Nothing on screen should differ from before.

| # | Do | Expect | Result |
|---|---|---|---|
| 1 | On a step, make a task for a helper's action. Start it, then complete it | The helper shows Helping, then Done | |
| 2 | The same for a person (partner) action | Contacted, then Active | |
| 3 | The same for a message action | Completing it marks the message Sent | |
| 4 | The same for an obstacle's follow-up task, and for an action that is the step itself | The obstacle follows as before | |
| 5 | Open Today and the Daily Log with a current dream | The same next dream step as before | |
| 6 | As an Admin, turn two-step sign-in to Everyone, then click any page as a person without it | The set-up page follows, as before | |
| 7 | As an Admin, turn the behaviour check off and on | It counts from the next click | |

After release, on the live site: the server log shows no new errors on `PATCH /api/v1/tasks/{id}/status`.
