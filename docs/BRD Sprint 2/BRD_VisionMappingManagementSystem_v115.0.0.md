# Business Requirements Document

> **Document note:** BRD **V115.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V102.1.0. Everything in those documents stays in force unless a requirement below changes it. V115 makes
> **the plan one map**: a person can put a step or task where it belongs, walk from a dream to a task and back without
> losing the place, and see where a percentage comes from. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 115 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. Several BRDs are written at the same time, so each got a
> topic of its own. **The coordinator of the work chose this scope, not the product owner.** "Implement" was read as "write
> down what to build"; nothing is built with this document. Section 11 lists what was considered and left out.
>
> **Checked against** `main` at `656531a8`, in two ways. **Measured in the browser** means: tried in the
> running app with Chromium on 1280 × 800, and on 390 × 844 where a phone differs, with an invented plan (one dream,
> 2 goals, 4 steps, 8 tasks). **Read from code** means: seen in the source, not tried. No people were observed. V102.1
> reached `main` afterwards; at `8be2bda3` the causes of P-1, P-2 and P-6 were read again in the code and are unchanged.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v115.0.0 · **Status:** Decisions D-115-1 to D-115-6
> answered by the product owner (each with option A, 25 Dec 2026); **not built**, waiting for the go-ahead · **Date:** 25 Dec 2026

---

## 1. Executive Summary

The method of VMS is a chain: vision area, dream, goal, step, task. The Vision Map shows it well. Working **along** the
chain is harder than it should be.

| # | Problem found | What V115 does |
|---|---|---|
| P-1 | **On a computer the map cannot move a step or task to another parent.** "Move to…" exists in the menu of the map, but only on a phone. On a computer the only way is the edit form on the Steps or Tasks page. The record itself does not offer it either | **Move to…** in the map and on the record, on every screen, with Undo |
| P-2 | **Dragging to another goal or step looks allowed, but does nothing, or changes something else.** The row under the mouse is marked as a target. Usually nothing happens after the drop and nothing is said. When two items happen to have the same internal number, **other items change places**: a step dropped on a goal swapped the two goals | Only rows that can take the item are marked; anywhere else the person is told how to move it. A drop never changes an item that was not dragged |
| P-3 | **A moved task does not go to the end, as intended.** It keeps its old place number, so it can land anywhere among the tasks of its new step. There is no Undo | It goes to the end, the message says where, and Undo puts everything back |
| P-4 | **Going up or down loses the place.** In the drawer over the map, a press on the goal, a step or a task leaves the map for a full page. No record leads back to its place on the map, and none leads to the next one | The drawer stays open and changes its content; **Previous**, **Next** and **Show on the map** |
| P-5 | **Links lead to a whole list.** On a record, an obstacle opens all obstacles, a message all messages, and the vision area all vision areas | Each link opens the thing it names |
| P-6 | **A goal can list its steps in the wrong order.** The page of a goal shows them as the database returns them, not in their sequence | The order of the plan, everywhere |
| P-7 | **A percentage does not say where it comes from.** Every child counts the same, a goal without steps counts as 0%, and a value typed by hand replaces the real one. Beside a worked-out value stands a button "Custom", which reads as if the value were typed | **How is this worked out?** beside each percentage |

**P-2, P-3 and P-6 are defects.** They can be corrected without the rest.

### Before and after

| | Today | After |
|---|---|---|
| Places on a computer where a step or task can be moved to another parent | 1 (the edit form of its list page) | **3**: map, record, form |
| Undo after moving to another parent | None | **1 press** |
| A task moved to a step with 3 tasks stands | Anywhere among them | **Last** |
| Ways from a record to the next one of the same step or goal | None | **1 press** |
| Links on a record that open a whole list instead of the thing named | 3 kinds | **0** |

"Today" comes from section 2, where each finding says how it was found. "After" is what the requirements ask for: it is a target, and was not tried.

**About writing more BRDs.** V102 advised to write no further BRD before phase 2 of V100, V101 and V102 is in use. The
product owner asked for this one anyway. Those phases are now on `main`, but their acceptance tests are still to do.
V115 therefore does not ask to go first; only its small phase 2 is worth an early place (section 9).

## 2. Project Background

### 2.1 What exists already

| Built in | What | Used here |
|---|---|---|
| V41 | Record page and drawer for goals, steps and tasks, with the path at the top | Gets the new ways up, down and sideways |
| V47 | The Tree: status, title and progress in the row; drag to change the order | Gets **Move to…** on a computer |
| V85 | **Move up**, **Move down**, **Move to…** and "Show only this goal" on a phone | The model for the computer |
| V38.6, V38.13 | Progress worked out from the children, or typed as "Custom" | Rules stay; they are explained |
| V101 | The dream page starts with the plan; large plans open down to the steps | Stays |
| V98, phase 4 | Search opens the record itself | The same way of linking is used |
| V102, V102.1 | Restore with Undo; hiding an item | Not repeated here |

### 2.2 Moving an item

| Where | Other place under the same parent | Other parent |
|---|---|---|
| Vision Map, computer | Drag | **Not possible** |
| Vision Map, phone | Move up, Move down | Move to…, within the same dream |
| Record page and drawer | Not possible | **Not possible** |
| Goals, Steps, Tasks pages | Drag on the Tasks board; sequence number of a step in its form | Edit, then the field **Dream**, **Goal** or **Step** |

**Measured in the browser:** the menu of a task on the map is Edit, Archive on a computer, and Move down, Move to…, Edit,
Archive on a phone. In the code, `moveActions` in `VisionMapTree.tsx` returns nothing when the screen is not a phone. `RecordDetail.tsx` shows
the dream of a goal as a link, and offers no field for the parent of any record.

**Dragging to another parent, measured in the browser at 1280 × 800:**

| Drag | Marked as a target | What happened |
|---|---|---|
| Task onto a task of the same step | – | The order changed. No Undo |
| Task onto a task of another step | Yes, dashed blue line | Nothing was sent, nothing was said |
| Task onto another step | Yes | Nothing was sent, nothing was said |
| **Step onto the other goal** | Yes | **The two goals changed places.** Nothing was said |

The cause, read from code: `useRowDrag.ts` accepts every row as a target. It then passes on only the number of the
dragged item, not its kind. `reorder` in `useTreeMutations.ts` looks for that number among the brothers of the target.
Usually it is not there, and the function stops without a message. Here step 1 was dragged, a goal 1 existed, and so goal 1
was moved. Numbers are given per kind across all accounts, so in daily use this will be rare, but nobody would understand it.

**What happens to a task that is moved.** The comment of `moveTo` says "at the end". For a step this is so: it gets the
next sequence number. A task keeps its old `sortOrder`, because the server does not change it when the step changes
(`TaskItemService.updateTask`). **Measured in the browser at 390 × 844:** the first task of a step, moved to a step with two
tasks, became the **first** there, not the last. The message was "Moved to 'Find a place to teach › Agree on the rent'",
without Undo.

**What moving changes besides (read from code).** The server works out the progress of both parents again, and takes obstacles on a task
along. When a step goes to another goal, its "starts after" link to a step of the old goal is removed. Nobody is told.

### 2.3 Moving through the plan

M = measured in the browser at 1280 × 800: the link was pressed, or its address was read from the open page. C = read from code.

| From | To | What happens today | |
|---|---|---|---|
| Drawer over the map | The dream, goal or step in its path, or a child | The map is left; a full page opens | M |
| Drawer | Previous or next task of the step | No way; close, find the row, open | C |
| Record page | Its place on the map | The path leads to the dream. The map opens as it was folded last, and does not show which item one came from | C |
| Record page | An obstacle or a message | The whole list opens | M for an obstacle, C for a message |
| Record page | The vision area | All vision areas open | M |
| Drawer of a step | **+ Task** | The Tasks page opens with a form. After saving one is on the Tasks page, not on the map | M up to the form |
| Map, computer | The record of a row | Menu ⋮, then Edit. A press on the title only marks the row; a double press renames it. On a phone a press on the title opens the record | M for the press on the title, C for the rest |

Files: `RecordDetail.tsx` (path, children, side panels, quick add), `usePlanRecordDrawer.tsx`, `useRecordDrawer.tsx`,
`TreeRowParts.tsx`.

### 2.4 The order of steps on the page of a goal

`RecordDetail.tsx` sorts the tasks of a step (`byStepOrder`), but not the steps of a goal. The server returns steps without
an order (`ServiceSupport.findAllForUser`). A database may then return a changed row last. The table of steps has no
number and no date, so the mistake is not visible as one.

**Measured in the browser:** a goal had "Compare three rooms" and "Agree on the rent". After the status of the first step was
changed, its page listed them as "Agree on the rent", "Compare three rooms". The map kept the right order.

### 2.5 Where a percentage comes from

| Rule in the code today | What a person can see of it |
|---|---|
| A parent is the plain average of its children; a small task counts as much as a large one | Tooltip "Worked out from its 2 goals" on the map, with the mouse only; "(auto)" on the record |
| A goal without steps keeps the number typed for it, 0 at the start, and counts in the dream | An empty field for a number |
| A typed value replaces the average until **Auto** is pressed | "Custom" and the button **Auto** on the map; "(custom)" on the record. The worked-out value is not shown |
| Archived children do not count | Nothing |

**Measured in the browser**, with a dream that has one finished goal and one goal without steps:

- The dream showed **50%**. No text said that the empty goal counts as 0%.
- The row read "50% **Custom**", although the value was worked out: "Custom" is there the name of a button.
- After 20% was set for the finished goal, the dream showed **10%**. The page of the goal said "20% (custom)"; that all its
  tasks were done was not said.

### Strengths (keep)

- The tree shows the whole plan in one view and remembers what was folded.
- Late and blocked items are counted on every level.
- The rules for progress are simple and the same on every page.
- Drawer and page show the same content, and a drawer has an address of its own.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-115-1 | An item in the wrong place is put right where it is seen | In a test, 5 of 5 people move a task to another step from the map without help |
| BO-115-2 | A move is never a riddle | Every move or refused drop gives a message; every move has Undo |
| BO-115-3 | The place in the plan is not lost | From any goal, step or task, its place on the map is 1 press away |
| BO-115-4 | People can explain their percentage | 4 of 5 people can say why an example dream stands at 50% |

How often people move items today is not known. **Assumption:** it happens mostly in the first weeks of a plan.

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The Vision Map: tree, and the way from its rows to a record.
- The page and drawer of a goal, step and task; the drawer of an obstacle where it links to the plan.
- Moving one goal, step or task to another parent; the order after a move.
- Explaining progress on the map, on the record and on the overview of dreams.

**Out of scope**

- Changing values in lists and boards, and several records at once (V103).
- Dates, the Timeline and reminders (V112). A move changes no date.
- The Dashboard, archive and restore (V102); hiding items (V102.1).
- Keyboard, screen-reader and touch use beyond what NFR-115-05 asks (V116).
- Other rules for progress, such as weights.
- Asking people for help (V106) and the pages of people and resources (V109).

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-115-1 | **Move to…** on the map and the record, with Undo, and a server call for it |
| DL-115-2 | A drawer that moves up, down and sideways; **Show on the map** |
| DL-115-3 | Links that open what they name; steps in the order of the plan |
| DL-115-4 | "How is this worked out?" |
| DL-115-5 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v115.csv`), `docs/UAT_V115.md` |

## 5. Assumptions & Constraints

### Assumptions

- People who drag a task onto another step want to move it there.
- People expect a press on a title to open the item, as in every list of VMS and on the phone map.
- Neither was asked or tested with people.

### Constraints

- The stack does not change. No new library. **No migration is expected.**
- **One small new server call is proposed** (section 7, Data and API), because a complete Undo of a move cannot be made
  safely with several separate calls. Existing calls go on working (API version 1).
- `RecordDetail.tsx` and `VisionMapTree.tsx` are close to 1,000 lines each. New behaviour goes into parts of its own.
- `RecordDetail.tsx` is also changed by V102 phase 3 (pull request 88, open at the time of writing) and by V103.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

The product owner chose the recommended option A for every decision on 25 Dec 2026. Building has not been approved yet.

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-115-1 | How much of this to build? | **A.** All, in three building phases. **B.** Phases 2 and 3 (moving, and going through the plan). **C.** Only phase 2, which corrects P-1 to P-3 and P-6. | **A**, with a stop after each phase | **A** (recommended; chosen by the product owner) |
| D-115-2 | How is an item moved to another parent on a computer? | **A.** **Move to…** in the menu, as on a phone; dragging goes on changing the order only, and says so. **B.** The same, and dragging onto another goal or step moves the item there. | **A**: a slip with the mouse then never changes the plan. **B** can follow when people ask for it | **A** (recommended; chosen by the product owner) |
| D-115-3 | What does a press on a title in the map do on a computer? | **A.** It opens the record, as on a phone. Renaming moves to **Rename** in the menu; Enter and F2 stay. **B.** As today: a double press renames, and a small **Open** button shows in the row. | **A**: the same press does the same everywhere. It changes a habit (FR-TRE-06), so the first time a short line names the new way to rename | **A** (recommended; chosen by the product owner) |
| D-115-4 | Where do links to goals, steps and tasks inside a drawer lead? | **A.** The same drawer shows the other record; the page behind it stays. **B.** To the full page, as today. | **A**. **Full screen** stays for those who want the page | **A** (recommended; chosen by the product owner) |
| D-115-5 | What if the moved item ends later than its new parent? | **A.** It is moved, its dates stay, and the message says so with a link. **B.** The move is refused until the date is changed. | **A**: this is how a task with a late date is treated today; V112 deals with dates | **A** (recommended; chosen by the product owner) |
| D-115-6 | Should a goal without steps count in its dream? | **A.** Yes, as today, and the explanation says so. **B.** No, it counts once it has a first step. | **A**: leaving it out would raise many percentages overnight, and hide a goal that nobody has planned | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for the recommended option of every decision.

### 6.1 WP1 Moving

| ID | Requirement |
|---|---|
| FR-115-01 | The menu ⋮ of a step and a task on the map has **Move to…** on every screen size, and so has the menu of the record page and drawer. For a goal it lists the other dreams. |
| FR-115-02 | Move to… opens a list with a search field, grouped by goal for a task. It names the present parent at the top. Archived and completed parents are not offered; hidden ones are marked as hidden. |
| FR-115-03 | On the map the list shows the present dream first, then **Other dreams**. |
| FR-115-04 | The moved item goes to the end of its new parent, for goals, steps and tasks alike. |
| FR-115-05 | The message names the new place: "Moved to 'Agree on the rent', as task 4 of 4." It has **Undo** and **Show**. |
| FR-115-06 | The message also says what changed with it, in one line each: a "starts after" link that was removed; a date later than the new parent's (D-115-5); a percentage of the old or new parent that changed by 10 points or more. |
| FR-115-07 | Undo brings back the old parent, the old place among its brothers and the removed link. When the old parent was archived or deleted in the meantime, nothing is changed and the message says why. |
| FR-115-08 | While dragging, only rows that can take the item are marked. Over any other row the mouse shows that dropping is not possible. |
| FR-115-09 | A drop on a row under another parent changes nothing and says: "Dragging changes the order. To put it under another step, use **Move to…**", with a button that opens it. |
| FR-115-10 | An item that was not dragged never changes, whatever its number. Changing the order by dragging has Undo on a computer too, as Move up and Move down have on a phone. |
| FR-115-11 | While a filter or Find is on, dragging is off, as today. A drag then shows one line that says so, with **Clear filters**. |
| FR-115-12 | When a move is refused, the item stays where it was, and the reason stands on its row with **Try again**. |

### 6.2 WP2 Going through the plan

| ID | Requirement |
|---|---|
| FR-115-13 | In a drawer, a press on a goal, step or task in the path, in the list of children or in the side panels shows that record in the same drawer (D-115-4). Browser Back returns to the record before it. Closing returns to the page behind, with the focus on the row of the first record. |
| FR-115-14 | The dream in the path of a drawer over its own map closes the drawer. Everywhere else it opens the map of that dream. |
| FR-115-15 | The record has **Previous** and **Next** among its brothers, in the order of the plan, with its place: "Task 2 of 4". At the ends the button is off. |
| FR-115-16 | When text in the record is not saved yet, going to another record asks as closing does (V98 phase 3). |
| FR-115-17 | **Show on the map** on every goal, step and task opens the map of its dream, unfolds the way to it, brings the row into view and marks it for 3 seconds. The address holds the item, so it can be shared. What was folded before stays remembered. |
| FR-115-18 | When a filter of the map would leave the item out, the filter is put aside for this visit, and one line says so. A hidden item shows as V102.1 decides. |
| FR-115-19 | An obstacle or a message on a record opens that obstacle or message. The vision area opens the vision map of that area. |
| FR-115-20 | In the drawer of an obstacle, the step or task it stands on, its goal and its dream are links that follow FR-115-13. |
| FR-115-21 | **+ Task** on a step and **+ Step** on a goal add a line inside the record, as on the map: title, owner and date. The person stays where they are. |
| FR-115-22 | On the map a press on a title opens the record on a computer (D-115-3). **Rename** stands in the menu. |
| FR-115-23 | The steps of a goal stand in the order of the plan, with their number and target date. Tasks of a step get their due date. |
| FR-115-24 | The obstacles on a task show once on its page, not twice. |

### 6.3 WP3 Understanding progress

| ID | Requirement |
|---|---|
| FR-115-25 | Each worked-out percentage on the map, the record and the overview of dreams is a button: **How is this worked out?** It works with a press, not only with the mouse over it. |
| FR-115-26 | The window lists the children with their percentages, and says the rule in one sentence: "The average of its 3 goals: 100%, 50% and 0%. Each counts the same." Each child is a link. |
| FR-115-27 | A child that has nothing under it is marked: "No steps yet: counts as 0%", with **Add a step**. |
| FR-115-28 | A typed value shows both: "Typed by you: 80%. Worked out from its steps: 45%", with **Use 45%**. The button to type a value is named **Type my own**, not "Custom". The same shows beside the percentage on the record. |
| FR-115-29 | Archived children are not in the list. When there are any, one line says that they do not count. |
| FR-115-30 | The numbers in the window always give the percentage shown. Where rounding makes a difference, the window shows the exact value. |

### Example: how a percentage is explained

> **Open a small language school: 50%**
> The average of its 2 goals. Each counts the same.
> Find a place to teach: 100%
> Find the first ten students: 0%. No steps yet: counts as 0%. **[Add a step]**

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-115-01 | A move and its Undo are saved completely or not at all. |
| NFR-115-02 | A person can move only their own records, and only under their own records. A test checks two people. |
| NFR-115-03 | Going to another record in the drawer shows it within 300 ms when the plan is loaded already. The plan is not loaded again for it. |
| NFR-115-04 | Show on the map works within 1 second with 50 steps and 500 tasks. |
| NFR-115-05 | WCAG 2.2 AA. Everything that can be dragged can also be done from the menu; the new place is read out. |
| NFR-115-06 | Light and dark mode and all interface styles follow DESIGN.md: one solid button, blue only for "act". |
| NFR-115-07 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-115-1 | A move never changes a title, a date, a status or a priority. |
| BR-115-2 | What looks like a target can take the item. |
| BR-115-3 | A link opens the thing it names, never only its list. |
| BR-115-4 | The rules for working out progress do not change with V115. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server, new call | One call to move a goal, step or task to a parent, at the end or at a given place. The answer holds the new place, the removed link, and what Undo needs. The same call, with those values, is the Undo |
| Server, existing calls | A task whose step is changed with `PUT /tasks/{id}` goes to the end of the new step, instead of keeping its old place number. **This is a change of behaviour** and is named in the CHANGELOG and `docs/API.md` |
| Connector for Claude | `move_item` uses the same service, so it gets the same order |
| Browser | Map, record, drawer, overview of dreams |
| Baselines | `openapi.json` and the contract snapshot are made again |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-115-01 | On a computer I move a task to another step from the map, and it stands last there. |
| AC-115-02 | I press Undo: it is back under its old step, in its old place. |
| AC-115-03 | I move a step that "starts after" another one to a different goal. The message tells me that the link was removed, and Undo brings it back. |
| AC-115-04 | I drag a task onto another step, and a step onto another goal: nothing changes, and VMS tells me how to move it. |
| AC-115-05 | I move a goal to another dream from its record. |
| AC-115-06 | From a task in the drawer I go to its step, then to its goal, and Back twice. The map behind never closed. |
| AC-115-07 | I go through all tasks of a step with Next, and see "Task 4 of 4" at the end. |
| AC-115-08 | On the page of a task I press Show on the map: the way to it is unfolded and its row is marked. |
| AC-115-09 | On a task I press an obstacle: that obstacle opens. |
| AC-115-10 | I change the first step of a goal. On the page of the goal it is still the first. |
| AC-115-11 | I add three tasks to a step in its drawer, and the drawer is still open. |
| AC-115-12 | I press the percentage of a dream and can say why it is 50%. |
| AC-115-13 | A goal with a typed 80% also shows me what its steps say. |
| AC-115-14 | A text I have typed but not saved is not lost when I press Next. |
| AC-115-15 | On a phone Move up, Move down and Move to… work as before. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-115-1 to D-115-6 | – |
| 2 Moving | WP1, with FR-115-23 (order of the steps) | Medium, with one server call |
| 3 Going through the plan | The rest of WP2 | Medium |
| 4 Progress | WP3 | Small |

### Where V115 fits

State on 25 Dec 2026, from `main` and the open pull requests:

| BRD | State |
|---|---|
| V97, V101, V102.1 | Built, on `main` |
| V98, V99, V100 | On `main`: V98 phases 2 to 4, V99 phases 2 and 3, V100 phases 2 to 4 |
| V102 | Phase 2 on `main`; phase 3 is an open pull request (88); phase 4 is not built |
| V105, V108 | Documents on `main`; not built |
| V103, V104, V106, V107, V109 to V114, V116 | Documents in open pull requests; nothing built |
| V117 to V119 | Written elsewhere; not seen in the repository |

| Order | Build | Why |
|---|---|---|
| 1 | What is open of V102 (phases 3 and 4) | Approved, and changes the same record page |
| 2 | A short round of acceptance tests | Advised by V102 and still to do |
| 3 | **V115 phase 2** | Corrects defects; stands alone |
| 4 | V103 phase 2, if approved | Its Undo for changed fields and the Undo of a move should use one pattern |
| 5 | **V115 phases 3 and 4** | With what the tests showed |

V115 needs none of the other new BRDs. Where V116 changes the keyboard use of the map, its rules hold for the new parts too.

### Where the work goes

| Phase | Files |
|---|---|
| 2, server | A new service for moving, used by `GoalService`, `VisionStepService`, `TaskItemService` and the connector; `ObstacleAnchorSync` and `ProgressCalculator` as they are |
| 2, browser | `tree/useRowDrag.ts`, `tree/useTreeMutations.ts`, `VisionMapTree.tsx`, `tree/PhoneControls.tsx` (the list becomes a shared part), `RecordDetail.tsx` |
| 3 | `record-detail/usePlanRecordDrawer.tsx`, `useRecordDrawer.tsx`, `RecordDetail.tsx`, `support/SupportRecordView.tsx`, `DreamDetailPage.tsx`, `tree/TreeRowParts.tsx`, `tree/TreeAddRows.tsx` |
| 4 | `ProgressCell.tsx` and a new window, `DreamDetailPage.tsx`, `RecordDetail.tsx` |

### Tests to add

- Backend: moving each kind; place at the end; Undo with the old place and link; an archived old parent; a parent of
  another person; everything or nothing; the connector.
- Unit: which rows take a drop, also with equal numbers of two kinds; the list of targets; order of steps; the numbers of the window against the percentage,
  with custom, empty and archived children.
- Browser: section 2 again on a computer and a phone; Back through three records; Show on the map with folded rows and
  with a filter; the accessibility check in light and dark mode. The tests of V47, V85, V101 and V102 must still pass.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| People who rename with a double press open the record instead | The first press opens; the title there can be edited at once. A short line names Rename the first time (D-115-3) |
| The drawer changes its content without being noticed | The heading and "Task 2 of 4" change, the focus goes to the heading, and it is read out |
| A script relies on a task keeping its place number after a change of step | Named in the CHANGELOG and `docs/API.md`; the reorder call sets any order |
| Undo of a move after other changes | It changes only parent, place and the removed link (FR-115-07) |
| Explaining progress starts a wish for other rules | BR-115-4; weights would be a BRD of their own |
| Several BRDs change `RecordDetail.tsx` | One phase at a time; new parts in files of their own |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-115-1 to D-115-6; accepts each phase |
| UAT testers | One person with a large plan; one who sets up a new plan |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V115

| Candidate | Why not now |
|---|---|
| Moving several items at once to another parent | V103 left it out too. Build the move of one item first, with its Undo |
| Dragging an item to another parent | Option B of D-115-2; easy to do by mistake in a long tree |
| Weights, so that a large task counts more | Changes every percentage; needs its own decision |
| A picture of the plan with boxes and lines | Looks good, but the tree already shows every level and can be used with the keyboard |
| A full page for a dream like that of a goal | V101 has just put the plan first on the dream page |
| Showing which steps wait for each other on the map | "Starts after" is about dates and order; belongs with the Timeline (V112) |
| Changing cards on the Tasks and Dreams boards | V88 and V103 |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-115-1 to D-115-6: option A; building not started yet | 25 Dec 2026 |
