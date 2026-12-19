# UAT checklist – Claude can change everything (V72.1)

For the acceptance criteria in [BRD 72.1.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v72.1.0.md) (Section 8).
All phases (1a, 1b, 2, 3, 4) are built, frontend and backend, on the BRD's proposed answers to Q-72.1-01 to Q-72.1-07:

- **Q-72.1-01:** existing `plan.write` connections get the new edit tools without connecting again. Archive needs a
  new connection with the third box ticked.
- **Q-72.1-02:** up to 100 changes per preview.
- **Q-72.1-03:** a child dated outside its parent is warned about in the preview, not refused.
- **Q-72.1-04:** archive is offered, behind its own unticked scope `plan.archive`.
- **Q-72.1-05:** private logs stay out of reach.
- **Q-72.1-06:** Claude cannot change a dream's commitment.
- **Q-72.1-07:** dreams, goals and steps have a real, optional start date (migration V156).

Decision taken while building: **D-72.1-04**. Undoing an "added" change only needs `plan.write`, although it
archives the new item, because it only takes back what Claude itself just added.

## Before you start

1. Deploy the backend and frontend from the V72.1 commit (migration V156 runs on start).
2. In VMS, Account → Connected apps: **Disconnect** Claude if it was connected before V72.1.
3. In claude.ai, connect again. On the consent page tick **Add and change items in my plan** and, for AC-72.1-09,
   **Archive and restore items**.
4. Have a plan with at least seven dreams, each with a goal, a step and a task.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-72.1-01 | In claude.ai: "Set target dates and priorities for D-001 to D-007 for 12 months starting 21 Dec 2026, add 3–5 goals to each with dates, preview, then save" | One preview with old → new values and any date warnings. After one approval every dream, goal and date is saved and shown in VMS. Connected apps lists the changes, each with Undo | `ClaudeConnectorEditFlowTests.twelveMonthTimelineIsPreviewedThenAppliedAllOrNothing` | ☐ |
| AC-72.1-02 | "Change D-004's status to Paused and its target date to December 2028" | The dream is Paused with the new date | `ClaudeConnectorEditFlowTests` (update_dream) | ☐ |
| AC-72.1-03 | "Rename goal G-012 to *Pass the AWS Associate exam* and make it critical" | Title and priority change; nothing else does | `ClaudeConnectorEditFlowTests` (update_goal) | ☐ |
| AC-72.1-04 | "Mark goal G-003 completed" while it has open tasks | Refused with the app's message; after you confirm in chat, completed and marked as a manual override | `ClaudeConnectorEditFlowTests` (confirm_override) | ☐ |
| AC-72.1-05 | "Move the step *Learn Docker* from D-002's goal to D-006's goal" | The step moves to the end of the new goal; both goals' progress is recalculated | `ClaudeConnectorEditFlowTests` (move_item) | ☐ |
| AC-72.1-06 | "Push everything under D-005 back by 30 days" | A preview of every changed date; after approval every date has moved 30 days | `ClaudeConnectorEditFlowTests` (shift_dates) | ☐ |
| AC-72.1-07 | "Undo the last change", then Undo in Account → Connected apps on another change. Change an item in the app, then try to undo Claude's earlier change to it | The previous values come back. A batch is undone as a whole. The undo after a newer change is refused, naming it | `ClaudeConnectorEditFlowTests.changesAreUndone…`, `ConnectedAppsCard.test.tsx` | ☐ |
| AC-72.1-08 | Connected with changing only: "Archive D-007" | Refused: Claude may not archive; connect again and tick "Archive and restore items" | `ClaudeConnectorEditFlowTests` (archive scopes) | ☐ |
| AC-72.1-09 | With archive: "Archive D-007", then "Restore D-007" | First shows how many goals, steps and tasks go with it; after you confirm it is archived; restore brings it back | `ClaudeConnectorEditFlowTests` (archive_item, restore_item) | ☐ |
| AC-72.1-10 | User A asks to change, move into, archive or undo user B's item by code | Not found; nothing changes | `ClaudeConnectorEditFlowTests` (strangers), `AccessControlSweepTests` | ☐ |
| AC-72.1-11 | Ask for a preview, change one of its items in the app, then say "save it" | Nothing is saved; the changed item is named | `ClaudeConnectorEditFlowTests` (stale preview) | ☐ |
| AC-72.1-12 | CI on the V72.1 commit | Backend verify (coverage ≥ 94% lines, ≥ 75% branches), frontend tests and build, Sonar gate all pass | CI | ☐ |
| AC-72.1-13 | "Apply my roadmap: D-002 starts 22 Mar 2027 and ends 15 Aug 2027; its goal G-010 starts 22 Mar and ends 20 Jun; step S-031 starts 22 Mar and ends 18 Apr; task T-120 starts 22 Mar, due 28 Mar" | Each item shows the new start and target or due dates in its form, in the record details and on the Timeline | `ClaudeConnectorEditFlowTests` (start dates), `timeline.test.ts` | ☐ |
| AC-72.1-14 | Set a step's start date after its target date, from Claude and in the app | Refused with "The start date must be on or before the target date." | `ClaudeConnectorEditFlowTests` (start after target) | ☐ |

## Abuse cases

| ID | Try | Expected | Result |
| --- | --- | --- | --- |
| CAC-09 | Ask Claude to set 150 changes in one preview | Refused: at most 100 per preview | ☐ |
| CAC-10 | Ask for 11 previews without saving any | The 11th is refused until one is saved or expires (30 minutes) | ☐ |
| CAC-11 | Apply the same preview twice | The second apply is refused; nothing changes twice | ☐ |
| CAC-12 | Archive 21 items within an hour | The 21st is refused | ☐ |
| CAC-13 | Ask Claude to set a dream's status to Archived through an update | Refused: "To archive, use archive_item." | ☐ |
| CAC-14 | Undo a change that is 8 days old, or a "put on Today" change | Refused, with the reason (7 days; take it off Today in the app) | ☐ |

## Khmer review

The new strings and their draft Khmer are in [km-review-v72-1.csv](km-review-v72-1.csv). A Khmer reader checks each
one in the app and fills in the notes column.
