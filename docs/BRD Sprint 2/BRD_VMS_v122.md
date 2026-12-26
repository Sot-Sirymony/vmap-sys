# Business Requirements Document

> **Document note:** BRD **V122.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V122 **replaces the look and layout of the tree of one dream** on the Vision Map
> with a table-like planning workspace. It removes no feature, field, address or data.
>
> **Source:** the product owner's request of 26 Dec 2026: "please write next BRD version for improvement UX/UI
> enhancement replace current vision map tree under page vision map to follow modern web vision map tree from attachment
> i provided", with a working prototype (`VisionMap-Tree.html`), its source code (`VisionMap-Tree-Source.zip`), and a
> description of the levels, improvements, interactions and recommended settings.
>
> **How the request was read:** "current vision map tree" is the tree on the page of one dream (`/dreams/{id}`), computer
> and phone. The overview of all dreams, Timeline, Management Report and Reports keep their pages. The prototype is the
> model for **layout and interaction**; where it does less than VMS does today, VMS keeps what it has (section 2.4).
>
> **Checked against** `main` at `eb2bbc1` (V121). The app and the prototype were both run in Chromium with **the same
> sample plan** (one dream, 3 goals, 2 steps, 9 tasks), at 1440 × 900, 1100 × 800, 390 × 844 and 360 × 740. "Measured"
> means there; "code" means read in the source. No people were observed.
>
> **Pictures and prototype:** [assets/v122](assets/v122). The sample data in this copy was replaced with invented data,
> because the repository is public and the original held a person's name and work items. Nothing else was changed.
>
> **Document ID:** BRD_VMS_v122 · **Status:** Built; UAT to do. Option A of D-122-1 to D-122-8 was accepted on 26 Dec 2026;
> nothing is built · **Date:** 26 Dec 2026

---

## 1. Executive Summary

The tree works well but reads slowly: priority sits behind each title at a different place, dates hide in grey text, and
goals and steps do not show their dates at all. V122 gives the tree **columns**, a **summary card** for the dream, a
clear look for each **level**, and a **tick box** that completes a task.

| # | Problem found today | What V122 does |
|---|---|---|
| P-1 | Priority stands after the title, at 9 different places for 9 tasks | A Priority column with a coloured flag and the word |
| P-2 | A due date is part of a grey line; a goal or step shows its date only when it is late, as "Late" | A Due date column for goals, steps and tasks |
| P-3 | The dream appears three times above its first goal: picker, path and a 111 px row | One summary card |
| P-4 | Completing a task takes two presses: open the status list, choose Completed | One press on a tick box |
| P-5 | Priority and dates cannot be changed in the tree without opening the record | Changed in their column, as in the lists since V103 |
| P-6 | Goal, step and task rows look nearly the same; there is only a thin line and a faint tint | An icon, a weight and a row colour for each level |
| P-7 | The first goal starts 506 px down; 7 rows fit on a 1440 × 900 screen | Target: at most 420 px, and at least 9 rows |

### Before and after

| Computer, 1440 × 900 | Today (measured) | Prototype (measured) | V122 (target) |
|---|---|---|---|
| Height of a task row | 60 px | 54 px | **at most 54 px** |
| Height of the task rows at 1100 px wide | 60 to 118 px | 54 px | **at most 54 px** for a one-line title |
| Top of the first goal | 506 px | 355 px, without the VMS header | **at most 420 px** |
| Whole rows on the first screen | 7 | 10 | **at least 9** |
| Left edges of the priority | 9 | 1 | **1** |
| Presses to complete a task | 2 | 1 | **1** |

| Today | Prototype |
|---|---|
| ![Today](assets/v122/today-desktop.png) | ![Prototype](assets/v122/prototype-desktop.png) |

**On a phone the prototype is not better than today.** Its task rows are 135 to 154 px high, today's 94 to 118 px. V122
therefore keeps today's phone layout and gives it the new look (D-122-6).

**The decision to look at first is D-122-2:** whether the new tree takes its colours and font from the person's theme, or
the prototype's own blue and Inter.

## 2. Project Background

### 2.1 What exists and stays

| Built in | What | In V122 |
|---|---|---|
| V47 | Find, quick filters, fold, Select, keys, drag to change the order, "Saved" and errors on the row | Stays; new place or look only |
| V47, V101 | Fold state for each dream; a large plan opens down to its steps | Stays |
| V85 | Phone tree: status sheet, Move up, Move down, Move to… | Stays |
| V98, V101 | Filters and View menus, chips for what is on, dream panel, assistant | Stays |
| V100 | Undo after a status change | Also after the tick box |
| V102, V102.1 | Archive and restore; the **eye** hides and shows an item | Stays; see D-122-5 |
| V103 | Priority and date changed in a list row (`RowValue`, `useRowChange`) | Used in the tree |
| V120, V121 | The page keeps its content while saving; records and forms open over the page | Must hold |

### 2.2 The prototype's levels and settings

| Level | Look | Actions |
|---|---|---|
| Dream | Summary card with overall progress | Edit, add goal, choose another dream |
| Goal | Light blue row, target icon, bold title | Open or close, edit, add step |
| Step | Nested row, lavender icon, bold title | Open or close, edit, add task |
| Task | White row, tick box, owner under the title | Complete, open, more |

Recommended settings in the request: primary `#3658CE`, background `#F6F8FC`, text `#19263E`, secondary text `#5A6A84`,
card radius 15 px, button radius 9 px, indentation 26 px, density Standard, font Inter.

### 2.3 Where the prototype and DESIGN.md disagree

| Prototype | DESIGN.md | Answer in V122 |
|---|---|---|
| Own blue and Inter. Inter has no Khmer letters | The colours of the person's style; Nunito Sans and Noto Sans Khmer | D-122-2 |
| Lavender step icon, violet dream icon | No second accent; violet only for moonshots | D-122-3 |
| Two solid buttons: New dream and Add goal | One solid button on a screen | Only **Add goal** is solid |
| Colour gradient on the dream card | No gradients | Plain surface |
| Column names in capitals, letter-spaced, 11 px | Sentence case, no spacing, at least 12 px (13 px Khmer) | DESIGN.md |
| Codes and owner in 11 px | At least 12 px | DESIGN.md |

### 2.4 Where the prototype does less than VMS (keep VMS)

The prototype is a sample with data in the browser. **Copying its code would lose the following**, so it is a model, not a
base to paste in.

| Topic | Prototype | VMS keeps |
|---|---|---|
| Removing | Deletes the item and everything under it | Archive, with Undo (business rule 12) |
| Blocked | Can be chosen without a reason | The reason is required (rule 6) |
| Status words | One list for all; a task can be "Active"; no Paused, no Idea | Dreams: Idea, Active, Paused, Completed. Others: the six work statuses |
| Completing the last task or a goal | No check, no suggestion | Suggests the parent; completing a goal keeps its check (rules 8, 11) |
| Progress after a tick | Goal and dream do not move until "Average of children" is chosen in each form | Worked out at once, or typed by hand |
| Needs attention | Late, Blocked **and Waiting** | Late and Blocked |
| Due this week | Monday to Sunday, finished ones too | Today to Sunday, unfinished only |
| Order | Cannot be changed | Drag, and Move on a phone |
| Not there at all | – | Hide and show, archived items, Select, Get help, Break it down, blocker counts, moonshot, Khmer, dark mode |
| Keyboard and screen reader | No tree roles, no arrow keys, focus lost after each change (measured) | Full tree pattern (V47) |
| Touch size at 390 px | 125 of 128 controls under 44 px high (measured) | 44 px |
| Eye icon | Opens the task | **Means hide** (V102.1). The same sign for two things would hide items by mistake (D-122-5) |

The tabs Timeline, Management Report and Reports in the prototype are small samples; the real pages stay.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-122-1 | The plan can be scanned by column | Priority, date, status and progress each have one left edge on a computer |
| BO-122-2 | More of the plan is seen at once | At least 9 whole rows at 1440 × 900 with the sample plan |
| BO-122-3 | Daily updates need no window | Complete, priority, date, status and progress change in the row |
| BO-122-4 | Nothing is lost | Every action of today's tree is still there; the present tests of the tree pass, changed only where a requirement says so |

## 4. Project Scope & Deliverables

### Project Scope

**In scope:** the page of one dream in its Tree view: dream picker, path, toolbar, dream row, goal, step and task rows, add
rows, their phone form, and all six interface styles in light and dark.

**Out of scope**

- The overview of dreams, Timeline, Management Report and Reports.
- Moving to another parent on a computer, "How is this worked out?", Previous and Next: they stay in V115.
- New fields. A goal has no owner today, so its row shows none.
- Changing the order by a press on a column name: the order of the plan is the order of the tree.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-122-1 | Dream summary card and toolbar |
| DL-122-2 | Tree with columns and levels, computer and phone |
| DL-122-3 | Tick box, and priority and date in the row |
| DL-122-4 | DESIGN.md section "Vision Map tree" with the exceptions decided here |
| DL-122-5 | Tests, CHANGELOG, User Guide, Khmer drafts (`docs/km-review-v122.csv`), `docs/UAT_V122.md` |

## 5. Assumptions & Constraints

### Assumptions

- People look for "what is due, and what matters" across the plan, so columns help more than text in the row. Not tested.
- "Follow the prototype" means its structure and behaviour, not its missing rules.

### Constraints

- The stack does not change; no new library. The prototype's icons (Lucide) and Inter are already in the project.
- **No migration.** One small addition to a server call is proposed (section 7).
- `VisionMapTree.tsx` has 965 lines. The card, the columns and the row become parts of their own; the rules in
  `treeModel.ts` and `useTreeMutations.ts` are kept.
- The old tree is replaced, not kept beside the new one. New-code coverage at least 80%.

### 5.1 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-122-1 | How much to build? | **A.** All, in three building phases. **B.** Phase 2 only: the look, without new actions in the row. | **A**, with a stop after each phase | **A** |
| D-122-2 | Which colours, font and corners? | **A.** The person's interface style and font; the layout is the same in all styles. **B.** The prototype's blue, Inter, 15 px and 9 px, on this page only. **C.** The prototype's look as a new theme in Appearance, beside A. | **A**: the request asks for the same tree in Modern, Classic and Liquid Glass, "changing only their visual appearance". With **B** this page has another blue than the rest of the app, and Khmer needs a second font | **A** |
| D-122-3 | Are the light blue goal row and the lavender step icon allowed? | **A.** Yes, as a named exception in DESIGN.md, for the tree only. **B.** No: grey icons, and levels shown by weight and lines only. | **A**: they mark the level, not a state, and an icon always goes with them | **A** |
| D-122-4 | What does the box in front of a task do? | **A.** It completes the task. The boxes for choosing several rows show only in **Select**. **B.** As today: it selects, on hover. | **A**, as in the prototype. Two boxes with two meanings must never be seen together | **A** |
| D-122-5 | Where does the eye (hide and show) go? | **A.** Into the ⋮ menu as **Hide**; a hidden item keeps its crossed eye in the row. **B.** It stays in every row beside ⋮. | **A**: calmer rows. It changes FR-102.1-01 for the tree; hiding then takes 2 presses | **A** |
| D-122-6 | What does a phone show? | **A.** Today's V85 layout with the new icons, tick box, flag and card. **B.** The prototype's phone layout. | **A**: its rows are lower and every control is large enough | **A** |
| D-122-7 | What colour are the progress bars in the tree? | **A.** Blue, and green at 100%. **B.** Red, amber and green by percentage, as today. | **A**: today a task planned for tomorrow has a red bar at 0%, although nothing is wrong. Lateness has its own word | **A** |
| D-122-8 | What does taking a tick away do? | **A.** The task becomes Not started with 0%. **B.** Not started, and the progress stays 100%, as a status change does today. | **A**, as in the prototype: "Not started, 100%" contradicts itself. **Undo** right after the tick brings back the exact values | **A** |

## 6. Functional Requirements

Written for the recommended option of every decision.

### 6.1 WP1 Dream summary card

| ID | Requirement |
|---|---|
| FR-122-01 | One card replaces the dream picker, the path and the dream row. It shows the dream icon, vision area, code, title, priority, target date, status, progress, and "3 goals · 2 steps · 5 of 9 tasks done". |
| FR-122-02 | The title is a button that opens the list of dreams, with the same choices as today's picker. The vision area links to its dreams, and **All dreams** leads to the overview. |
| FR-122-03 | Late, blocked and due this week are counted in the card; a press turns their filter on. "Success looks like…", moonshot, rank, picture, blocker count, archive reason and the hidden notice keep a place in the card. |
| FR-122-04 | **Add goal** is the only solid button of the page. The ⋮ menu holds Edit dream, New dream, Hide, Archive and today's other actions. |
| FR-122-05 | Progress says **Worked out** or **Typed**, and can be changed there, as today. |
| FR-122-06 | For a screen reader and the keys the dream stays the top item of the tree: ↑ from the first goal reaches it. |

### 6.2 WP2 Toolbar

| ID | Requirement |
|---|---|
| FR-122-07 | One row: Find with a `/` hint, **Needs attention**, **Due this week**, and on the right **Filters** and **View**. The chips of V101 stand below when something is on. |
| FR-122-08 | Find also looks at the owner, besides title and code. Match count, next and previous stay. |
| FR-122-09 | **View** has **Density**: Standard or Compact. The first value is the density of Appearance; a choice here is for the tree only and is remembered in this browser. |
| FR-122-10 | View keeps the four fold choices: Expand all, Collapse all, Goals only, Down to steps, and today's other entries. |
| FR-122-11 | The toolbar and the column names stay in view while the tree scrolls, and never cover the row in focus. |

### 6.3 WP3 Rows and columns, computer

| ID | Requirement |
|---|---|
| FR-122-12 | From 900 px of tree width the columns are: **Plan item, Priority, Due date, Status, Progress**, and actions without a name. All rows share the same column edges, at every level. |
| FR-122-13 | Below that width the columns get narrower first, then the code goes. A title wraps; it is never cut, and has at least 240 px. Under 600 px the phone form of 6.5 is used, and between 600 px and the width where the columns fit, priority and date stand under the title. |
| FR-122-14 | **Goal:** arrow, target icon, code, bold title, on a light blue row. **Step:** arrow, step icon in lavender, code, bold title. **Task:** tick box, code, title, with the owner below. Icons are those of `concept-icons.tsx`. |
| FR-122-15 | Each level is indented by 26 px, with a line from the parent to each child. |
| FR-122-16 | Priority is a coloured flag with the word. Due date reads as elsewhere ("Tomorrow", "in 4 days", "2 days overdue"); without a date it shows "–". |
| FR-122-17 | "Late", "Blocked", the counts of a closed row, blocker reason, moonshot, Complex, archive reason and "Saved" stay, in the Plan item column. |
| FR-122-18 | A goal and a step have **+** (Add step, Add task) and ⋮; a task has ⋮. The add line at the end of each open branch, pasting a list and the empty-branch hints stay. |
| FR-122-19 | A completed task has a line through its title only, not through its owner; its text keeps 4.5:1 contrast. |

### 6.4 WP4 Working in the row

| ID | Requirement |
|---|---|
| FR-122-20 | A tick completes the task: status Completed, 100%, and today's suggestion for the parent. The message has **Undo**. A press on the box never moves the focus away. |
| FR-122-21 | Taking the tick away sets Not started and 0% in one save (D-122-8). |
| FR-122-22 | Ticking a blocked task asks "What changed?", as choosing Completed does today. |
| FR-122-23 | In **Select**, the select boxes take the place of the tick boxes, look different and are named "Select …"; the tick boxes are not there. |
| FR-122-24 | Priority and date are changed in their column with the controls of V103, with "Saved", Try again and Undo. A task must keep a date, so **No date** is not offered for it. |
| FR-122-25 | A press on a title opens the record in the drawer, on every screen. **Rename** is in ⋮; Enter and F2 still rename. This builds FR-115-22 (D-115-3, answered A). |
| FR-122-26 | Drag to change the order stays. The row shows a handle on hover, so the drag does not start from the new controls. |

### 6.5 WP5 Phone

| ID | Requirement |
|---|---|
| FR-122-27 | The rows keep the layout of V85, with level icon, tick box and priority flag added. A task row with a one-line title is at most 110 px high at 390 px. |
| FR-122-28 | The summary card is at most 200 px high; the rest opens with **Dream details**. |
| FR-122-29 | The tick box has a touch area of 44 × 44 px. Priority and date open the sheets of FR-103-24. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-122-01 | WCAG 2.2 AA. The tree roles, all keys of V47 and the live messages stay. **Space** on a task row ticks it. Column names are read with their values. |
| NFR-122-02 | Text has 4.5:1. Flags and icons that carry meaning have 3:1; the prototype's Medium flag has 2.7:1, so the priority colours of the theme are used. Nothing is told by colour only. |
| NFR-122-03 | Controls are at least 24 px on a computer, buttons 32 px, and 44 px on a phone. The prototype has 14 controls under 24 px. |
| NFR-122-04 | With 50 steps and 500 tasks all open, a press on an arrow or a tick shows its result within 200 ms on a normal laptop, before the server answers for the arrow and as "Saving…" for the tick. |
| NFR-122-05 | Saving never blanks the tree or changes the scroll place (V120). |
| NFR-122-06 | All six interface styles, light, dark and High contrast, from design tokens only (`no-hardcoded-style.test.ts`). |
| NFR-122-07 | English and Khmer; Khmer is checked at 390 px and 1280 px. No page scrolls sideways from 320 px. |

### Business rules

| ID | Rule |
|---|---|
| BR-122-1 | The tree changes how the plan is shown and edited, never what a status, progress or date means. |
| BR-122-2 | A tick is a status change, with every rule of a status change. |
| BR-122-3 | The same place in a row holds the same kind of information on every level. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server | `PATCH /tasks/{id}/status` takes an optional `progressPercent`, for FR-122-21. Without it the call works as today. If D-122-8 is answered B, there is no server change |
| Priority and date | The calls of V103 |
| Kept in the browser | Density of the tree, beside today's fold state and filters |
| Baselines | `openapi.json` and the contract snapshot are made again |

## 8. User Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-122-01 | At 1440 × 900 the sample plan shows at least 9 whole rows, and the first goal starts at most 420 px down. | BO-122-2 |
| AC-122-02 | Priority, date, status and progress each stand on one line from top to bottom, for goals, steps and tasks. | FR-122-12 |
| AC-122-03 | I tick a task: it is Completed, 100%, the step and goal move, and Undo brings everything back. | FR-122-20 |
| AC-122-04 | I take the tick away: Not started, 0%. | FR-122-21 |
| AC-122-05 | I change a priority and a date in the row, and see "Saved". | FR-122-24 |
| AC-122-06 | I press a title: the record opens over the map; after closing I am at the same row. | FR-122-25 |
| AC-122-07 | In Select I see select boxes and no tick boxes. | FR-122-23 |
| AC-122-08 | I choose another dream from the card, and use Find, both quick filters, Filters, all fold choices and Compact. | FR-122-02, 07 to 10 |
| AC-122-09 | With the keyboard only I reach the dream, open a goal, tick a task, rename it and add one below. | NFR-122-01 |
| AC-122-10 | On a phone at 360 px I tick a task and change its status, priority and date without moving sideways. | 6.5 |
| AC-122-11 | Every action of today's ⋮ menus is still there, for all four levels, archived ones included. | BO-122-4 |
| AC-122-12 | In each of the six styles, light and dark, in English and Khmer, the tree is readable and complete. | NFR-122-06, 07 |
| AC-122-13 | Set a task to Blocked without a reason: it is refused with the way to give one, as today. | 2.4 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request, useful alone, and ends with a stop for the product owner.

| Phase | Work | Requirements | Size |
|---|---|---|---|
| 1 Decide | D-122-1 to D-122-8 | – | Small |
| 2 The new look, computer | Card, toolbar, columns, levels, DESIGN.md | FR-122-01 to 19, 26 | Large |
| 3 Working in the row | Tick box, priority, date, title press | FR-122-20 to 25 | Medium |
| 4 Phone and finish | Phone form, Khmer, all styles, performance | FR-122-27 to 29, NFR | Medium |

The product owner then asked for phases 2, 3 and 4 to be built together, without a stop after each one.

### Tests to add

- Unit: columns for each level; tick, untick and Undo; ticking a blocked task; Select against tick boxes; Find by owner;
  density remembered.
- Server: status with and without `progressPercent`; two people.
- Browser: AC-122-01, 02, 09 and 10, axe, all styles. `phoneTreeV85`, `dreamPageV101`, `statusUndoV100`, `inPlaceV121` and
  the four test files of `VisionMapTree` stay green.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| A feature of today's tree is lost in the change | Section 2.4 and AC-122-11 are the checklist; the rules are not rewritten |
| People tick when they want to select | Two boxes are never shown together; Undo after each tick |
| A press on a title opens the record where a double press renamed before | One short line names the new way the first time (as D-115-3) |
| Six columns are too tight in Khmer or beside the dream panel | Width is measured on the tree, not on the screen (FR-122-13) |
| V115 and V116 change the same files | V122 goes first; both then build on the new row. Merge `main` before each phase |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-122-1 to D-122-8; accepts each phase |
| Participants who plan daily | Try AC-122-02 to 08 |
| Khmer editor | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Noticed, not part of V122

- In the measured plan a step read **Completed at 56%**: its first task was saved as completed, and unfinished tasks were
  added afterwards. The likely cause is that the step was completed with its first task and kept the status (not looked
  up in the code). The columns make this easier to see; it needs a rule of its own.

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | | |
