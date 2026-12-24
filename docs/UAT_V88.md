# UAT checklist – The Tasks board (V88)

For the acceptance criteria in [BRD 88.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v88.0.0.md) (Section 8).
Built on the answers to D-88-1 to D-88-5 (all option A); the differences are in the BRD's build note.

## Before you start

1. Deploy the frontend. There is no backend change and no migration.
2. Use a computer and open **Tasks**, then **Board**. To see the first-time view again, clear this site's data in the
   browser.
3. Have a few tasks in each column, one blocked with a reason, and 35 completed.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-88-01 | 1,280 px window, sidebar open. Add a task "Practise five sample papers before the exam next week and write down the three topics I got wrong" under a step with a long name | The whole title is on the card, with no "…" | ☐ |
| AC-88-02 | Set the window to 1,024, 1,280, 1,440 and 1,920 px | Every open column is easy to read (at least 260 px) | ☐ |
| AC-88-03 | 1,920 px, sidebar open, open every column | All six columns fit, no sideways scroll | ☐ |
| AC-88-04 | Look at an ordinary card at 1,280 px | The status menu and ⋮ are on one line | ☐ |
| AC-88-05 | Point at a long step name | A tooltip shows Goal › Step in full | ☐ |
| AC-88-06 | Look at a blocked task's card | **Get help** and **Break it down** side by side; the card is clearly shorter than before | ☐ |
| AC-88-07 | Open the board for the first time. Open **Completed**, reload the page | Completed and Paused are strips with counts; after the reload Completed is still open | ☐ |
| AC-88-08 | Drag a card onto the folded Paused strip | The strip lights up, its count goes up by one, it stays folded | ☐ |
| AC-88-09 | Press the **blocked** chip, then press it again | Only Blocked shows, open; then your folded columns are as you left them | ☐ |
| AC-88-10 | 1,280 px: press the round button at the right edge until the end | One more column each time; at the end the button is gone | ☐ |
| AC-88-11 | Open Completed, scroll back to the left, set a card to Completed in its status menu | The board scrolls to Completed; the card is at the top, highlighted for a moment | ☐ |
| AC-88-12 | With 35 completed tasks open Completed | 20 cards, **Show all (35)**, and 35 in the heading | ☐ |
| AC-88-13 | Use only the keyboard, then a screen reader | You can fold, open, scroll and move a card; it reads "Paused, 2 tasks, folded" | ☐ |
| AC-88-14 | Open the board on a phone | As before: tabs, one column, nothing folds | ☐ |
| AC-88-15 | Open the Goals board | Nothing is folded; columns are wide | ☐ |
| AC-88-16 | Switch to Khmer | Titles in full; the new buttons have Khmer names | ☐ |

## Also check

| What | Expect | Pass |
|---|---|---|
| Your own real board in the style you use, light and dark | Nothing cut off, nothing overlapping | ☐ |
| A trackpad swipe, and Shift with the mouse wheel | The board scrolls sideways | ☐ |
| Reduce motion on, then press the edge button | The board jumps instead of gliding | ☐ |
| The boards of Vision areas, Dreams, Steps, Obstacles, Partners and Messages | Wider columns; folding works; nothing folded at first | ☐ |
