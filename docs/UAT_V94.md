# UAT checklist – Errors shown in the dialog they belong to (V94)

For the acceptance criteria in [BRD 94.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v94.0.0.md) (Section 8).
Built on the answers to D-94-1 to D-94-6 (all option A).

## Before you start

1. Deploy the backend and the frontend. There is no migration.
2. One participant with a vision area, a dream, a goal with a target date, a step in it, and at least seven tasks.
3. Chrome with the developer tools (**Network → Offline**, and **Request blocking**), and a phone or a 360 px window.
4. To make a request fail on purpose: open the window first, then switch the network to **Offline** or block the address,
   and press the button.

## Acceptance criteria

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-94-01 | **Goals → Create goal**. Paste a title of more than 220 characters, fill in the rest, press **Create goal** | The form stays open, the title is marked and says "Use at most 220 characters."; nothing appears on the page behind | ☐ |
| AC-94-02 | Shorten the title and press **Create goal** again | Saved, the form closes and a flag confirms it | ☐ |
| AC-94-03 | Edit the goal: change its title and give it a date earlier than its step's date | The reason is above the buttons; the new title and the date are still in the form | ☐ |
| AC-94-04 | After a failed save press **Cancel**, then open the form again | No error on the page and none in the form | ☐ |
| AC-94-05 | Repeat AC-94-01 to AC-94-04 on Vision Areas, Dreams, Steps, Tasks, Partners, Obstacles, Messages and Reviews, offline where no rule fits | The same on each page | ☐ |
| AC-94-06 | Fill in a new goal, go **Offline**, save; go online, press again | "VMS could not be reached…" and your text is kept; then it is saved once | ☐ |
| AC-94-07 | Open the archive question of a task, go **Offline**, press **Archive** | The question stays open with the reason; **Cancel** closes it; online, trying again works | ☐ |
| AC-94-08 | On a computer (a phone's cards have no tick boxes): select five tasks, block the archive address of two of them, press **Archive selected (5)**, then **Archive** | "3 of 5 archived.", the two with code, title and reason. Unblock; **Try again** repeats only those two | ☐ |
| AC-94-09 | Open a saved report, **More actions → Rename**, type a name, go **Offline**, **Save** | The window is still open with the name you typed | ☐ |
| AC-94-10 | In a task's details set the status to **Blocked**, type a reason, go **Offline**, **Mark blocked** | The reason is still there, with a red error and no green tick | ☐ |
| AC-94-11 | Press **Create goal** twice quickly, and once more with Enter twice | One goal each time | ☐ |
| AC-94-12 | Fill in a new goal, block the address of the goals list (reading only), save | The form closes, success is reported, and the page offers **Retry** | ☐ |
| AC-94-13 | Block the address of the goals list and open **Goals** | The error is on the page with **Retry** | ☐ |
| AC-94-14 | Repeat AC-94-01 and AC-94-06 with a screen reader | The failure is read out; focus is on the first marked field, or on the message | ☐ |
| AC-94-15 | At 360 px repeat AC-94-06 in the Dream and the Task form | The message is in view without searching | ☐ |
| AC-94-16 | Switch to Khmer and repeat AC-94-01, AC-94-03 and AC-94-06 | General and field messages are in Khmer (`docs/km-review-v94.csv` lists the server messages that are not yet) | ☐ |

## Other dialogs to sample

Go **Offline** after opening each: disconnect an app, remove a strength, archive a habit, skip a Streamline stage, undo the
last plan, move a task to a date on Today, move a whole step on the timeline. Each stays open with the reason.
