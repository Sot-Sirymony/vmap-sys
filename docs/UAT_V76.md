# UAT checklist – Clearer steps, tasks, dates and check (V76)

For the acceptance criteria in [BRD 76.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v76.0.0.md) (Section 8).
Each phase adds its rows when it is built.

## Before you start

1. Deploy the backend and the frontend from the V76 commit (migrations V167 and V168 run by themselves).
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

## Phase 3: dates, weeks and reviews

| AC | Do this | Expect | Pass |
|---|---|---|---|
| AC-76-10 | With about 20 items without dates, open **When** and choose **Suggest dates** | A list of old and new dates; **Apply** sets them, none before today or after its parent, longer steps get longer windows; **Undo** takes them out | ☐ |
| FR-76-33 | Make a few dates wrong and choose **Fix all** | The list shows each change and what it could not fix, with why | ☐ |
| FR-76-31 | Date a new goal after the dream and choose **Move the dream to {date}** | It asks first; the dream's page shows the new date; **Undo** moves it back | ☐ |
| AC-76-11 | A 12-hour step due Friday with a start date three weeks earlier | About 4 hours in each week, not 12 in one; items without hours are named under the chart | ☐ |
| FR-76-38 | Set 2 hours a week, then try each choice under **Make it fit** | Each shows its changes first; **It's fine as it is** leaves one line under Advice on Check and add | ☐ |
| FR-76-34 | Change the hours and days on When | The same values in Account settings; Today's hours a day follow | ☐ |
| AC-76-12 | Choose a weekly review on Wednesday and add the plan | Today shows the weekly notice on Wednesday, not on the Saturday after; a user without a rhythm still gets it after 7 days | ☐ |
| AC-76-16 | At 360 px, walk through **When** | No sideways scroll of the page; the chart scrolls in its own box; **Next** stays in view | ☐ |

## Phase 4: check and add

| AC | Do this | Expect | Pass |
|---|---|---|---|
| FR-76-43 | Open **Check and add** on a draft with gaps and helpers; choose each count | The names match the draft; the reviews are in words | ☐ |
| FR-76-44 | Break a saved step into tasks first | **What this changes** says the step becomes complex | ☐ |
| FR-76-45 | Leave a step without an owner and a gap without a kind | One list by place: the owner under **Needs fixing**, the gap under **Your call**; the rule is under **Details** | ☐ |
| FR-76-47 | Choose **Show me** on an item | Its step opens at the item, marked; **Back to Check and add** returns | ☐ |
| FR-76-49 | Look beside **Add plan** while something is open | "1 item needs fixing"; choosing it goes there. On a phone both stay at the bottom | ☐ |
| FR-76-50 | Keep a **Your call** item, then change it | It asks again | ☐ |
| FR-76-45 | With AI: **Ask AI to look** | Items marked **AI suggestion** under Ideas; **Add plan** can still be pressed. Nothing runs before the tap | ☐ |
| FR-76-52 | Add a plan, leave, and come back the next day | The dream's page and Build my plan show "Plan added" with **Undo**; it archives everything added | ☐ |
| FR-76-52 | Add a plan, finish one of its tasks, then **Undo** | "Some of this plan has changed since. Archive items one by one on the vision map." | ☐ |
| FR-76-53 | Make a dream with the Dream Coach, add its plan, then **Undo** | It asks: **Undo all** or **Undo plan only** | ☐ |

## Also check

- Make two steps wait for each other in **Starts after**: both say so, and **Check and add** lists it under **Needs fixing**.
- **Find gaps in these steps** with and without the fear journal box; a suggested gap you do not approve is not added.
- Repeat AC-76-01 in Khmer and with the keyboard only (Escape closes the gap; focus returns to the button).
