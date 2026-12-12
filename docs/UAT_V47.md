# UAT checklist – Vision Map Tree (V47)

For the acceptance criteria in BRD 47.0.0 (AC-47-01 to AC-47-17). No migration. Account **Participant** with one
dream holding 5 goals and 25 steps, 4 overdue tasks and 2 Blocked tasks. Check in English and Khmer, light and dark,
in every interface style, on a laptop (1280 px) and a phone (360 px).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-47-01 | Open the dream's Tree | No empty add fields; each goal and step has one **+ Add step / + Add task** link; no tick boxes until **Select** is on or a row is hovered or focused | `VisionMapTree.v47.test.tsx` (AC-47-01) | ☐ |
| AC-47-02 | Laptop 1280 px wide: open the dream | The dream row is in the first screen; the commitment card, share card and Build my plan are in the **Dream panel** on the right; **Hide dream panel** hides it, and it stays hidden for that dream | – (manual) | ☐ |
| AC-47-03 | **Fold → Collapse all**, then **Fold → Goals only**; leave and come back | Only the dream, then the dream and its goals; the fold is kept | `VisionMapTree.v47.test.tsx`, `treeModel.test.ts` | ☐ |
| AC-47-04 | Type "venue" in **Find in plan** | "Book the venue" with its step, goal and dream; "1 of 1"; the match is marked; **Esc** brings the Tree back as it was | `VisionMapTree.v47.test.tsx`, `treeModel.test.ts` | ☐ |
| AC-47-05 | Type the task's code (e.g. "T-014") | The same task is found | as above | ☐ |
| AC-47-06 | Look at the dream row and the rows | "4 late · 2 blocked · n due this week"; **Late** and **Blocked** chips on those tasks; "n late" / "n blocked" on their steps and goals | `VisionMapTree.v47.test.tsx`, `treeModel.test.ts` | ☐ |
| AC-47-07 | Choose **Needs attention** (or the "4 late" link) | Only the 6 tasks and their parents | as above | ☐ |
| AC-47-08 | Needs attention on a dream with nothing late or blocked | "Nothing matches" and **Clear filters** | `VisionMapTree.v47.test.tsx`, `VisionMapTree.flows.test.tsx` | ☐ |
| AC-47-09 | **+ Add task** on a step, paste five lines, confirm **Add 5** | Five tasks in order with the row's owner and date; the add row stays open | `VisionMapTree.v47.test.tsx` | ☐ |
| AC-47-10 | Same, on a step whose step, goal and dream have no date | Asked for a due date first; nothing created until one is given | `VisionMapTree.v47.test.tsx` | ☐ |
| AC-47-11 | Focus a step row, press **N** | The add-task row opens with focus in the title; **Esc** closes it and returns to the row | `VisionMapTree.v47.test.tsx`, `VisionMapTree.flows.test.tsx` | ☐ |
| AC-47-12 | Task row → ⋮ → **Edit**; close the drawer | The record detail drawer opens; the address has `?open=…&openKind=task`; closing returns focus to the row | `VisionMapTree.flows.test.tsx`, `DreamDetailPage.test.tsx` | ☐ |
| AC-47-13 | Change a status inline while the server refuses (e.g. stop the backend) | The row keeps the old status and shows the reason and **Try again**; nothing above the Tree | `VisionMapTree.v47.test.tsx` | ☐ |
| AC-47-14 | Rename a step inline | "Saved" beside it for about 2 seconds; a screen reader announces it | `VisionMapTree.v47.test.tsx` | ☐ |
| AC-47-15 | Khmer: open the Tree and the drawer for a goal, a step and a task; open the dream's Edit form | No English words (codes and the person's own text excepted) | `treeWording.test.ts` | ☐ |
| AC-47-16 | 360 px: open a dream with four levels open | Each row is one line unless it has a date, owner or marker; no sideways scroll; the toolbar stays at the top with Find, Filters and ⋯ | `VisionMapTree.v47.test.tsx` (toolbar), e2e phone check | ☐ |
| AC-47-17 | **Select**, tick two tasks, **Archive selected** | The BRD 29 confirm and archive work as before; **Done** leaves Select and clears the ticks | `VisionMapTree.v47.test.tsx`, `VisionMapTree.flows.test.tsx` | ☐ |

Also check:

- **Edit in the drawer** keeps every field the old forms had: goal Rank, Moonshot and vision, Target date scheduling;
  step Owner, Kind of gap (with the suggested helper) and "What is missing"; task Rank and Energy. Moving a task out
  of Blocked asks **What changed?**; a stuck task offers **Break into smaller tasks** under •••
  (`RecordDetail.planFields.test.tsx`).
- A bar on the Timeline opens the same drawer (TL-FR-27); a dream bar still opens the dream's form.
- Keys: **/** or **Ctrl/⌘+F** inside the Tree focuses Find; **\*** opens everything under the row; **-** closes every
  branch; **S** turns Select on or off. The help under **?** lists them, and opens by itself on the first visit only.
- Quick filters and Select are remembered per dream in this browser; Find is not.
- Dragging still reorders siblings when no filter is on; it is off while any filter is on.
- Axe on `/dreams/{id}` in light and dark: no violations; the focused row is never under the sticky toolbar.

Khmer: review the drafts in `docs/km-review-v47.csv`.
