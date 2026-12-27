# UAT checklist – The plan as one map (V115)

For the acceptance criteria in [BRD 115](BRD%20Sprint%202/BRD_VMS_v115.md). Built with option A of D-115-1 to D-115-6.

## Before you start

1. Deploy the backend and the frontend. There is no migration.
2. One person with two dreams. One dream has 2 goals, 4 steps and 8 tasks, and one step that "starts after" another. A laptop
   and a phone.
3. Read the Khmer drafts in `docs/km-review-v115.csv`.

## Moving

| Do this | Expect | Pass |
|---|---|---|
| On a laptop choose ⋮ → **Move to…** on a task and pick another step | It stands last there; the message says "as task 4 of 4" (AC-115-01) | ☐ |
| Press **Undo** | It is back under its old step, in its old place (AC-115-02) | ☐ |
| Move the step that "starts after" another to a different goal, then **Undo** | The message says the link was removed; Undo brings it back (AC-115-03) | ☐ |
| Drag a task onto another step, and a step onto another goal | Nothing changes; VMS says how to move it (AC-115-04) | ☐ |
| Drag a task to another place in its step, then **Undo** | The order changes and comes back | ☐ |
| Type in Find, then drag | It says that dragging is off, with **Clear filters** | ☐ |
| Open a goal and move it to another dream from ⋮, then **Show** | It is under the other dream, and its row is marked (AC-115-05) | ☐ |
| Change the first step of a goal and open the goal | It is still the first (AC-115-10) | ☐ |
| On a phone use Move up, Move down and Move to… | They work as before (AC-115-15) | ☐ |
