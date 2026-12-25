# UAT checklist – Restore, one truth, the Dashboard (V102)

For the acceptance criteria in [BRD 102.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v102.0.0.md) (Section 8). Built on the answers to D-102-1 to D-102-5 (all option A).

## Before you start

1. Deploy the backend first (migration V180), then the frontend.
2. People: one person with a large plan, and one who uses the Dashboard every day; each on a computer and on a phone.
3. For AC-102-05 and AC-102-06 use records that were archived, or restored, before this version.

## Phase 2: archive and restore

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-102-01 | Archive a goal with 2 steps and 6 tasks. Turn on **Show archived** and choose **Restore** on the goal | "Restored: 1 goal, 2 steps, 6 tasks." All nine are back, with the same status, progress and dates | ☐ |
| AC-102-02 | Do the same with a vision area, a dream and a step | Everything under them is back each time | ☐ |
| AC-102-03 | Archive one task today. Tomorrow archive and restore its goal | That task stays archived | ☐ |
| AC-102-04 | Archive a goal and press **Undo** | Everything is as before | ☐ |
| AC-102-05 | Restore a goal that was archived before this version | VMS asks whether to restore its steps and tasks; **Restore all** and **Only the goal** both do what they say | ☐ |
| AC-102-06 | Open a goal or step that an earlier Restore brought back alone | A line says how many are still archived. **Look at them** shows them on the Vision Map. The line does not come back | ☐ |
| AC-102-07 | Choose **Delete permanently** on an archived goal. Press **Cancel** | The question names the goal and says how many steps and tasks go, archived ones included | ☐ |
| AC-102-14 | Archive a goal on the Timeline and press **Undo** | Its steps and tasks are back too | ☐ |
| AC-102-15 | Archive an active dream and restore it | It is active, not paused | ☐ |
| AC-102-16 | Create a partner from a "find help" step. Archive the step together with the partner, then restore the step | The partner is back | ☐ |
| AC-102-17 | Restore a goal and press **Undo** in the message | Exactly the same records are archived again | ☐ |
| AC-102-18 | Ask Claude (connector) to restore a goal | Claude names the same numbers as VMS | ☐ |
| AC-102-19 | Delete and restore a step inside a Streamline review | Works as before | ☐ |

## Phase 3: one truth and honest words

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-102-08 | Put an open critical obstacle on a step and open the Dashboard | It is under **Needs attention**, without scrolling; "All clear" does not show for blocked work; **Blocked** counts the step, and a press lists it | ☐ |
| AC-102-09 | Compare the Dashboard with the Management report for the same area | The same numbers of late, blocked and off-track items | ☐ |
| AC-102-12 | Open an address that does not exist | "This page does not exist", inside the menu, with **Go to Today** and **Search** | ☐ |
| AC-102-13 | Look at lists, messages and the report with one and with several items | "1 goal" and "3 goals", never "goal(s)" | ☐ |

## Phase 4: a shorter Dashboard

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-102-10 | Open **Habits and growth** on the Dashboard. Come back tomorrow on the same device | It is still open; another person on that device has their own choice | ☐ |
| AC-102-11 | Open all three topics and look for every figure you used before | All are there, except the chart **Progress trend** | ☐ |

## Also check

- One press archives a task everywhere: the list, the board, the Vision Map, its own page and Catch up; each time with **Undo**.
- Archiving several goals at once and pressing **Undo** brings back all of them.
- The page in Khmer: the new texts are drafts until `docs/km-review-v102.csv` is reviewed.
- With a screen reader: the messages are read out, and **Undo** and **Restore all** can be reached.
