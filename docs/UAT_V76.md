# UAT checklist – Clearer steps, tasks, dates and check (V76)

For the acceptance criteria in [BRD 76.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v76.0.0.md) (Section 8).
Each phase adds its rows when it is built.

## Before you start

1. Deploy the backend and the frontend from the V76 commit (no migration).
2. A participant with a dream, one goal with a measure, a partner "Aunt Mary" (Financial) and a Helper "Youth grant" (Funding, Money).
3. For the AI rows: AI consent and a working Claude API key.
4. For AC-76-05: a draft saved **before** the deploy with a risk on a step.

## Phase 1: steps, gaps and helpers

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-76-01 | In **Steps**, on a step choose **Something is missing** → Money, "a laptop for editing", **Yes, it could stop it** → **Save gap** | "Money: a financial partner, sponsor or fund usually helps" while choosing; the step then shows "Missing: Money · could stop it · no helper yet" | ☐ |
| AC-76-02 | Open that gap again | **Who or what can help?** offers Aunt Mary, then Youth grant | ☐ |
| AC-76-03 | **Suggest helpers**, **Use for this gap** on a course, **Save gap**; go to Tasks and back | The course is still on the gap | ☐ |
| AC-76-04 | Add Aunt Mary to the gap, a new person to a Skill gap, and **Add plan** | The obstacle "a laptop for editing" (Money, High) is on its step with Aunt Mary and the course To ask; the course is a new Helper; Aunt Mary is unchanged; the new person is a partner To contact and a Helper. **Undo** archives the new records only | ☐ |
| AC-76-05 | Open the older draft | The risk is a gap on its step; a risk without a step asks for one | ☐ |
| AC-76-16 | At 360 px, walk through Steps, a gap and the summary | No sideways scroll; the gap is a bottom sheet with **Save gap** in view | ☐ |
| AC-76-17 | Turn AI off and repeat AC-76-01 | Everything works by hand; no AI buttons | ☐ |

## Phase 2: tasks

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-76-06 | In **Tasks**, choose **Break into tasks** on a simple step and paste five lines into **One task per line** | Five tasks owned by Me, no status field; **Undo** shows for 10 seconds until the first task | ☐ |
| AC-76-07 | Give a task a date after its step's date | "After this step's date" at once; **Things to fix** lists it; **Use {date}** fixes it | ☐ |
| AC-76-08 | **⋮ → Can't start yet** → Skill, a note, **Save gap**; then **Add plan** | The task is Blocked with that reason; its obstacle is in Today's Stuck group with **Get help** | ☐ |
| AC-76-09 | Move tasks up and down, add the plan | The same order on the vision map tree, the step's record and the Tasks page opened from the step | ☐ |
| D-76-5 | Break a step already in your plan into tasks and add; then **Undo** | The saved step becomes complex, and simple again after Undo; nothing else on it changes | ☐ |
| FR-76-26 | With AI: **Suggest tasks for {n} steps without tasks**, then **Cancel** | "2 of 3 steps" while it works; what already arrived stays | ☐ |

## Also check

- Make two steps wait for each other in **Starts after**: both say so, and **Check and add** lists it under Must fix.
- **Find gaps in these steps** with and without the fear journal box; a suggested gap you do not approve is not added.
- Repeat AC-76-01 in Khmer and with the keyboard only (Escape closes the gap; focus returns to the button).
