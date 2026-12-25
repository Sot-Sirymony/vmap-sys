# UAT checklist – Working directly in the lists and boards (V103)

For the acceptance criteria in [BRD 103.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v103.0.0.md) (Section 8).
Built on the recommended option of D-103-1 to D-103-8.

## Before you start

1. Deploy the backend first, then the frontend. There is no database migration.
2. People: one person with many tasks, on a computer and on a phone.

## Phase 2: several records

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-103-01 | Select 5 tasks of which one was changed in another tab, and set a priority | "4 of 5 changed", the one left and why; the list shows the new values | ☐ |
| AC-103-02 | Change 12 tasks and press **Undo** | All 12 are as before, with their progress | ☐ |
| AC-103-03 | Complete the last open tasks of a step together and press **Undo** | The step and the goal are open again | ☐ |
| AC-103-04 | Set several tasks to Blocked | One question for the reason; a task that had one keeps it | ☐ |
| AC-103-05 | Select 5 tasks, then filter so that 2 are left | Only 2 are selected, and VMS says so | ☐ |
| AC-103-06 | Move 4 late tasks by one week | Each has its own old date plus 7 days | ☐ |
| AC-103-08 | Rename a task in another tab, then change its priority here | The new name stays | ☐ |
| AC-103-11 | Drag a task card to Blocked; drag a goal with open steps to Completed | Both ask first | ☐ |
| AC-103-15 | Resolve an obstacle that blocks a task, then **Undo** | It asks for the root cause, the task goes on, and Undo blocks it again | ☐ |

## Phase 3: values in the row

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-103-07 | Look at a completed goal in the list, then open it | Its priority is text in the row; the drawer can change it | ☐ |
| AC-103-09 | Change a priority, then a due date, in the Tasks list | Two presses each; the row stays; **Saved** and **Undo** show | ☐ |
| AC-103-10 | Set a step's date before the date of one of its tasks | The old date returns, with the earliest date offered | ☐ |
| AC-103-16 | On a phone, press the date on a task card | A sheet with date choices and the priority | ☐ |
| AC-103-17 | Set a task's date after its step's date | It saves, with a note and a link to the step | ☐ |

The browser checks for AC-103-02, -09 and -10 and the phone sheet are in `frontend/e2e/listEditingV103.e2e.ts`.

## Phase 4: keys, phone selection and Columns

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-103-12 | With the keyboard only: go to a row with `j`, press `p`, choose High, press `u` | The priority changes, then is as before | ☐ |
| AC-103-13 | On a phone, change the date of one task, then the priority of three selected tasks | Both work; the bar stands above the menu bar | ☐ |
| AC-103-14 | Hide the Rank column on Goals; open the page the next day | It is still hidden; the titles are not narrower | ☐ |
