# UAT checklist – For every person and device (V116)

For the acceptance criteria in [BRD 116](BRD%20Sprint%202/BRD_VMS_v116.md). Built with option A of D-116-1 to D-116-5.

The automatic checks ran in Chromium only. **Everything marked "real device" has never been tried and needs a person.**

## Before you start

1. Deploy the frontend. There is no migration and no change to the backend.
2. One person with a dream, 2 goals, 4 steps and 8 tasks, three of them due today.
3. A computer, an iPad, an Android tablet and a phone. NVDA on Windows, or VoiceOver on a Mac or iPad.
4. Read the Khmer drafts in `docs/km-review-v116.csv`.

## With the keyboard alone

| Do this | Expect | Pass |
|---|---|---|
| Open a task from the list, change its status in the drawer, press `u` | The old status is back and the drawer is still open (AC-116-01) | ☐ |
| Archive the third task from ⋮, then press `u` | The focus is on the next task, then on the one that came back (AC-116-03) | ☐ |
| Tick a task on Today with the space bar | The focus is on the next task (AC-116-04) | ☐ |
| Type a title with the letter `u` in it while a message with Undo shows | It is only a letter (AC-116-05) | ☐ |
| Press Alt + ↑ on a task, then choose **Move down** in ⋮ | The message says the new place; the focus stays on the task (AC-116-08) | ☐ |
| On the Tasks board press Alt + ↓ on a card | It moves within its column (AC-116-09) | ☐ |
| Sort the tasks by title and open ⋮ | **Sort by Order to change the order** stands in place of the two | ☐ |
| Press `?`, switch off **Single-letter keys**, press `n` and `u`, then Ctrl + K | Nothing happens; then Search opens (AC-116-14) | ☐ |

## With a screen reader (real device)

| Do this | Expect | Pass |
|---|---|---|
| Change a status in the list, in the drawer and on the board | You hear once what happened, each time (AC-116-02) | ☐ |
| Archive a task and press `u` | You hear the message, "Press u to undo", then the name of the row you are on | ☐ |
| Save a form that is refused | You hear the reason at once | ☐ |
| Go to the progress chart on the Dashboard | You hear its latest figures; **View as table** reads as a table (AC-116-13) | ☐ |

## On an enlarged page

| Do this | Expect | Pass |
|---|---|---|
| In a window of 1,280 x 800 px set the zoom to 400% and create a task | You see each field whole while you fill it in (AC-116-06) | ☐ |
| Go back to 100% | The bars and the buttons of a form stay in view (AC-116-07) | ☐ |

## With a finger (real device)

| Do this | Expect | Pass |
|---|---|---|
| On an iPad and an Android tablet, upright and sideways, press ⋮, a status and a tick box in each list | Right at the first try (AC-116-10) | ☐ |
| The same in the drawer of a task and on the map of a dream | Right at the first try | ☐ |
| Turn a phone sideways and create a task with its keyboard open | The field you type in is in view | ☐ |
| On a computer with a mouse, open the lists | They look as before (AC-116-11) | ☐ |

## Motion and language

| Do this | Expect | Pass |
|---|---|---|
| Turn on **Reduce motion** in Appearance and press "11 done" on Today | The page jumps without sliding (AC-116-12) | ☐ |
| Do the first four lines in Khmer | The texts are Khmer and nothing is cut off (AC-116-15) | ☐ |
