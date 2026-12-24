# Business Requirements Document

> **Document note:** BRD **V88.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V87.0.0. Everything in those documents stays in force unless a requirement below changes it. It improves
> the **Board** view of the **Tasks** page (`/tasks`) on a computer and a tablet: columns wide enough to read, the full
> task title on every card, cards that are shorter and calmer, and six columns that fit the screen better. The phone
> board of V86 (one column at a time, chosen by tabs) does not change. It does not remove a feature, a rule, a field or
> any data.
>
> **Source:** the product owner's request of 23 Dec 2026: "when viewing the Board tab on the web, the width of each
> progress column is too narrow, cutting off the task card titles. Increase the column width so the full task card
> titles are clearly visible on the web view; other causes, improve based on recommendations."
>
> **Checked against** `main` at `c2f51c3d` by reading the code. The widths below are **worked out from the CSS**, not
> measured in a browser (the backend was not running). Phase 1 confirms them in a real browser before any change.
> Files read: `pages/TasksBoardPage.tsx` (1,293 lines; the board card is lines 1178 to 1232),
> `components/common/StatusBoard.tsx` (274 lines; shared by eight pages), `styles/global.css` (the `.kanban`,
> `.kanban-column`, `.list-card`, `.board-card-*` and `.row-actions` rules), `components/layout/Sidebar.tsx`
> (open width 232 px), `hooks/useStoredState.ts`, and `DESIGN.md`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v88.0.0 · **Status:** Phases 1 to 5 built, awaiting UAT and
> Khmer review; decisions D-88-1 to D-88-5 answered (all option A) · **Date:** 23 Dec 2026

---

## 1. Executive Summary

The Tasks board is where people move work forward on a computer. Today its columns are so narrow that the most
important thing on a card, **what the task is**, is cut off after three lines.

- **Columns are the smallest the CSS allows.** The board asks for six columns of at least 240 px (200 px on screens
  from 900 to 1,439 px wide). After the sidebar and the page margin there is never room for six such columns below
  about 1,750 px, so every column shrinks to that smallest width and the board scrolls sideways.
- **Titles are cut off.** A card title is limited to three lines (`-webkit-line-clamp: 3`) and ends in "…". At a
  1,280 px window the card has about 140 px for text, about 16 to 18 characters a line, so a title longer than about
  50 characters is cut. The nine-word sample title of V86, "Practise five sample papers before the exam next week"
  (53 characters), is already cut. There is no tooltip, so the only way to read it is to open the task.
- **The card's own controls crowd the text.** The status menu (about 130 px) and the ⋮ button (36 px) do not fit side
  by side in 140 px, so they wrap onto two lines. A blocked card also stacks **Get help**, **Break it down** and a
  partner link on top of each other, so one blocked card can be taller than the screen.
- **Space goes to columns that are rarely used.** **Completed** and **Paused** take as much width as **In progress**,
  and Completed keeps every finished task, so it is usually the longest column.
- **It is hard to see that there is more to the right.** The sideways scroll has no hint, so people miss the
  Blocked, Completed and Paused columns on a laptop.

V88 fixes these with five work packages, all in the frontend:

1. **Wider columns, full titles** (WP1): a column is at least 260 px on a computer, the card title is never cut on
   a screen 600 px or wider, and a long word breaks instead of spilling over.
2. **Calmer cards** (WP2): status and ⋮ on one line; the blocked-card buttons side by side; the step name on one line
   with the full name in a tooltip, as DESIGN.md asks.
3. **Columns you can fold** (WP3): any column folds into a narrow strip with its name and count; it still takes a
   dropped card. Completed and Paused start folded (D-88-2).
4. **Easy to see and reach every column** (WP4): a fade and a scroll button at the edge when more columns are off
   screen; column headings stay in view while the cards scroll.
5. **A shorter Completed column** (WP5): the 20 most recently finished tasks, then **Show all**.

Because seven other pages draw their boards with the same `StatusBoard` part, WP1, WP3 and WP4 help them too
(D-88-3).

## 2. Project Background

### Current state (worked out from the CSS at `c2f51c3d`, Modern style, sidebar open)

How the width is shared: window − sidebar (232 px) − page margin (2 × 32 px from 900 px; 2 × 24 px in Classic) =
board width. Six columns and five gaps share it, but no column goes below its smallest width.

| Window | Board width | Column width the CSS asks for | Column width you get | Hidden to the right | Text width inside a card | Title cut after |
|---|---|---|---|---|---|---|
| 1,280 px | about 984 px | at least 200 px, gap 10 px | 200 px | about 270 px | about 140 px | about 50 characters |
| 1,440 px | about 1,144 px | at least 240 px, gap 12 px | 240 px | about 360 px | about 180 px | about 65 characters |
| 1,920 px | about 1,624 px | at least 240 px, gap 12 px | 260 px | none | about 200 px | about 75 characters |

Text width inside a card = column − column padding (2 × 14 px) − column border (2 px) − card padding (2 × 14 px) −
card border (2 px). A semi-bold 16 px title fits about 8 to 9 px per character.

| Area | What it does today |
|---|---|
| Board layout (`.kanban`) | CSS grid, `repeat(6, minmax(240px, 1fr))`; `minmax(200px, 1fr)` from 900 to 1,439 px; scrolls sideways with no hint. |
| Column (`.kanban-column`) | Heading (status name, or a lozenge in Tracker, and a count), then the cards in their own scroll area, up to the screen height. |
| Card title (`.board-card-title`) | A button that opens the record drawer; clamped to 3 lines with "…"; long words break (`overflow-wrap: anywhere`). |
| Card place (`.board-card-tag`) | The step name on one line with "…"; no tooltip. |
| Card actions (`.row-actions`) | A status menu (MUI `Select`) and the ⋮ menu; wrap onto two lines when the card is narrow. |
| Blocked card | Blocker reason, **Get help** (full-width button), the ideal-partner link, **Break it down** (full-width button). |
| Completed column | Every completed task that passes the filters, in list order. |
| Phone (below 600 px) | One column at a time, chosen by status tabs with counts (V86). Not part of V88. |

### Measured in a real browser (phase 1, 23 Dec 2026, before any change)

Chromium, production build, new account (Modern style, light, sidebar open), 900 px high window. Ten tasks: titles of 12
to 200 characters, one task blocked once, one blocked three times, an ideal partner profile on the step. Classic and
Liquid Glass are within 6 px of Modern on an ordinary card; Tracker's cards are shorter because its text is 14 px.

| Window | Board width | Column width | Hidden to the right | Text width, short step name | Text width, 50-character step name |
|---|---|---|---|---|---|
| 1,024 px | 912 px | 200 px | 338 px | 140 px | 297 px, cut off at the card's edge |
| 1,280 px | 1,000 px | 200 px | 250 px | 140 px | 297 px, cut off at the card's edge |
| 1,440 px | 1,144 px | 240 px | 356 px | 180 px | 297 px, cut off at the card's edge |
| 1,920 px | 1,624 px | 261 px | none | 201 px | 297 px, cut off at the card's edge |

**What really cuts the titles.** Not the three-line limit: the title is a button, and `-webkit-line-clamp` does not cut
the lines inside a button, so titles of 97 and 200 characters showed all their lines. The cause is the **step name**. It
is kept on one line, and the card's grid grows to fit it, so a long step name makes everything in the card wider than the
card, and the right-hand part of the title, the date, the percentage, the owner and the menu is cut off with no "…".
This happens at all four widths, 1,920 px included, so wider columns alone would not have fixed it.

**Card heights (the baseline for AC-88-06), short step name, Modern:**

| Card | 1,024 and 1,280 px | 1,440 px | 1,920 px |
|---|---|---|---|
| Ordinary, 53-character title | 334 px (status and ⋮ on two lines, 74 px) | 254 px | 254 px |
| Blocked once, 53-character title, 83-character reason | **580 px** | **470 px** | **470 px** |
| Blocked three times, 32-character title | 887 px | 722 px | 698 px |

With the long step name the once-blocked card measures 450 px at every width, but only because its text runs on past the
edge of the card, so the short-step numbers are the fair baseline.

### Strengths (keep)

- Drag and drop between columns, drop on a card to reorder, and a status menu for people who do not drag (FR-26.2).
- Moves are read out to screen readers.
- Filters, the summary chips and **Blocked** as a one-column view (`?status=BLOCKED`).
- The record drawer opens from the title.
- The V86 phone board.

### Gaps (change)

| ID | Gap | Effect |
|---|---|---|
| G-88-1 | Columns stay at their smallest width on most laptop screens | Titles cut, controls wrap |
| G-88-2 | Title clamped to 3 lines with no tooltip | People cannot tell tasks apart without opening each one |
| G-88-3 | Status menu and ⋮ wrap; blocked-card buttons stack | Cards are taller, fewer fit on screen |
| G-88-4 | Step name truncated without a tooltip | Against DESIGN.md ("full path in a tooltip") |
| G-88-5 | Completed and Paused take full width | Less room for the columns where work happens |
| G-88-6 | No sign of columns off to the right | Blocked and Completed are missed |
| G-88-7 | Completed column grows without end | Long scroll, slower page with many tasks |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-88-1 | Every task title can be read on the board without opening the task | 0 cut titles at 1,024, 1,280, 1,440 and 1,920 px, for titles up to 200 characters |
| BO-88-2 | Columns wide enough to read | Every open column at least 260 px wide from 600 px up |
| BO-88-3 | More of the active work on the first screen | At 1,440 × 900 with Completed and Paused folded, Not started, In progress, Waiting and Blocked are all in view with the sidebar folded to the rail |
| BO-88-4 | Shorter cards | An ordinary card's status and ⋮ on one line; a blocked card at least 30% shorter than today |
| BO-88-5 | Nothing gets harder | Drag and drop, reorder, the status menu, filters and keyboard use work as before; no accessibility check fails |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The Board view of `/tasks` on screens 600 px and wider.
- The shared `StatusBoard` part and its CSS (layout, column folding, edge hint), which the other seven boards also
  use (D-88-3).
- The task board card in `TasksBoardPage.tsx`.
- The four interface styles (Classic, Modern, Liquid Glass, Tracker), light and dark, and the three densities.
- Khmer drafts for the new words.

**Out of scope**

- The phone board (below 600 px), the List view and This week's plan.
- Any backend change, API change or migration. Folded columns are kept on the device, like the chosen view
  (`useStoredState`).
- Resizing a column by dragging its edge (see Other candidates).
- Swimlanes (rows by dream or goal).

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-88-1 | New board CSS: column width, title, card padding, edge hint, sticky headings |
| DL-88-2 | `StatusBoard`: folding columns, the edge hint and scroll buttons, an optional per-column limit |
| DL-88-3 | Task board card: one-line actions, side-by-side blocked buttons, step-name tooltip |
| DL-88-4 | Unit tests and a browser check `e2e/taskBoardV88.e2e.ts` at 1,024, 1,280, 1,440 and 1,920 px |
| DL-88-5 | `docs/km-review-v88.csv`, a CHANGELOG section, a User Guide section, `docs/UAT_V88.md` |

## 5. Assumptions & Constraints

### Assumptions

- Most board use on a computer is on a 1,280 to 1,920 px wide window.
- People read a task's title to decide what to do next; the rest of the card is secondary.
- Folded columns are a personal choice for one device; they need not follow the person to another device.

### Constraints

- The stack does not change (CLAUDE.md). No new library: folding and the edge hint are plain React and CSS.
- DESIGN.md: buttons at least 44 px tall; one primary button per screen; the step path on one line with the full path
  in a tooltip; dates never wrap.
- The 600 px phone breakpoint stays the theme's `sm` value; no new breakpoint numbers.
- `StatusBoard` is shared. A new behaviour is turned on by a prop, so a page that does not pass it looks the same as
  today apart from WP1 widths (D-88-3).
- Files stay under 800 lines where they already are; `TasksBoardPage.tsx` is already 1,293 lines, so the card moves
  into its own file (`components/tasks/TaskBoardCard.tsx`) instead of growing the page.
- New-code coverage at least 80%; Sonar new-code gate.
- Shared files: `km.ts` gets one `// V88 ...` block at the end.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-88-1 | How should six columns fit a laptop screen? | **A.** Wider columns (at least 260 px), columns you can fold, and a clear sideways scroll. **B.** Wrap the board into two rows of three columns, no sideways scroll. **C.** Keep six narrow columns and only stop cutting titles. | **A**: the board still reads left to right like the work does; **B** breaks drag between rows and hides the second row below the screen; **C** makes cards very tall |  A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-88-2 | Which columns start folded the first time? | **A.** Completed and Paused. **B.** None; people fold what they want. **C.** Any empty column. | **A**: they are the columns least used day to day, and the count stays visible. Once a person folds or opens a column, their choice wins |  A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-88-3 | Do the other seven boards (Vision areas, Dreams, Goals, Steps, Obstacles, Partners, Messages) get the changes? | **A.** Yes for WP1 widths, WP3 folding and WP4 edge hint (shared part), with nothing folded at first; WP2 and WP5 Tasks only. **B.** Tasks only; the other boards keep today's look. | **A**: same part, same problem, almost no extra work; nothing starts folded on them, so nobody is surprised |  A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-88-4 | How many completed tasks does the Completed column show? | **A.** The 20 most recently completed, then **Show all (n)**. **B.** All, as today. **C.** Only those completed in the last 14 days. | **A**: short by default, nothing hidden for good; **C** hides old work with no way back on the board |  A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-88-5 | How much of a title shows on a card? | **A.** All of it, always, from 600 px up. **B.** Up to 5 lines, the rest in a tooltip. | **A**: the request; titles are rarely over 120 characters, and the wider column keeps them to 2 to 5 lines |  A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |

## 6. Functional Requirements

### 6.1 WP1 Wider columns, full titles

| ID | Requirement |
|---|---|
| FR-88-01 | From 600 px up, every open column is at least **260 px** wide and grows to share spare width (`minmax(260px, 1fr)`). The 900 to 1,439 px rule that lowers it to 200 px is removed. |
| FR-88-02 | On the board, the column padding is 10 px and the card padding 12 px in every style and density (Compact may go to 8 px for the column only), so the text inside a 260 px column is at least **212 px** wide, about 25 characters a line. |
| FR-88-03 | From 600 px up, the card title is shown in full: no line limit, no "…" (D-88-5 A). Below 600 px V86's rules stay. |
| FR-88-04 | A long word or a pasted link in a title breaks onto the next line instead of widening the card (`overflow-wrap: anywhere`, kept). |
| FR-88-05 | At 1,920 px with the sidebar open and no column folded, all six columns fit with no sideways scroll. |

### 6.2 WP2 Calmer cards (Tasks)

| ID | Requirement |
|---|---|
| FR-88-06 | The status menu and ⋮ sit on one line at 260 px in every style. The status menu shows the current status as a small chip-like control sized to its text, still at least 44 px tall, and still has the label "Move to status". |
| FR-88-07 | The step name stays on one line and ends in "…" when long, with the full **Goal › Step** path in a tooltip and in the accessible name (DESIGN.md). The due date never wraps. |
| FR-88-08 | On a blocked card, **Get help** and **Break it down** sit side by side as outline buttons (each at least 44 px tall) and wrap only when both labels do not fit. The ideal-partner link becomes one short line under them. |
| FR-88-09 | The blocker reason shows up to 3 lines with "…", and its full text in a tooltip and in the record drawer. (A title is never cut; a blocker reason is detail.) |
| FR-88-10 | The order on a card stays: title; step and due date; progress; blocker part; code, follow-up, checklist, priority and owner along the bottom; status and ⋮. |
| FR-88-11 | The board card moves into `components/tasks/TaskBoardCard.tsx`; the page passes it in. Its behaviour does not change. |

### 6.3 WP3 Columns you can fold

| ID | Requirement |
|---|---|
| FR-88-12 | Each column heading has a fold button (an icon with a 44 × 44 px hit area, label "Fold {status} column"). A folded column is a **44 px** wide strip showing the status name written top to bottom and its count, and a button "Open {status} column". |
| FR-88-13 | A folded column still takes a dropped card: it lights up on drag-over like an open column, and the moved card's count updates. The move is read out as today. |
| FR-88-14 | The folded columns are kept on the device for each board (for example `vms-board-folded-tasks`), with `useStoredState`. First time on Tasks: Completed and Paused are folded (D-88-2 A). |
| FR-88-15 | A filter that shows one column (`?status=BLOCKED`, the summary chips) always shows that column open, whatever is stored, and does not change what is stored. |
| FR-88-16 | Screen readers hear "{status}, {count} tasks, folded" for a folded column; the fold button says whether the column is open (`aria-expanded`). |
| FR-88-17 | Below 600 px folding does not show; the phone tabs already pick one column. |

### 6.4 WP4 Easy to see and reach every column

| ID | Requirement |
|---|---|
| FR-88-18 | When columns are off screen to the right or left, that edge of the board shows a soft fade and a round scroll button (44 px, "Show more columns" / "Show earlier columns") that moves the board by one column. They disappear at each end. |
| FR-88-19 | Shift + mouse wheel and a trackpad swipe scroll the board sideways as today; the arrow buttons are an extra, not a replacement. |
| FR-88-20 | Each column heading stays at the top of its column while its cards scroll (sticky). |
| FR-88-21 | When a card is moved by the status menu into a column off screen, the board scrolls that column into view, and the card is briefly highlighted (no movement when the person asked for reduced motion). |

### 6.5 WP5 A shorter Completed column (Tasks)

| ID | Requirement |
|---|---|
| FR-88-22 | The Completed column shows the **20 most recently completed** tasks (by `completedAt`, then by the last change), then a text button **Show all (n)**; pressing it shows the rest until the page is left (D-88-4 A). |
| FR-88-23 | The column count always shows the full number, not 20. |
| FR-88-24 | With **Completed** chosen as the filter, or a search term typed, the limit does not apply. |
| FR-88-25 | Dropping a card into Completed puts it at the top of the 20, so the person sees it land. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-88-01 | Works in the four styles, light and dark, at all three densities, and with Khmer text (Khmer lines are taller; titles still show in full). |
| NFR-88-02 | No accessibility check (axe) fails on the `/tasks` Board view at 1,280 px. Fold, open and scroll buttons have names and visible focus rings; the board is usable with the keyboard alone. |
| NFR-88-03 | Contrast of the folded strip text and the edge fade over cards meets 4.5:1 for text and 3:1 for the buttons. |
| NFR-88-04 | A board of 300 tasks (100 completed) renders in under 300 ms more than today on a mid-range laptop; WP5 should make it faster. |
| NFR-88-05 | The phone board (320 to 599 px) looks and works exactly as in V86; the V86 browser checks still pass unchanged. |
| NFR-88-06 | Every new string has a Khmer draft in `docs/km-review-v88.csv`. |
| NFR-88-07 | No plan data changes. Folded columns are a device setting, not plan data, and no other user ever sees them. |

### Business rules

| ID | Rule |
|---|---|
| BR-88-1 | A task's title is never shortened on a board 600 px or wider. |
| BR-88-2 | Folding a column hides cards from view only; it never changes a task, a filter result or a count. |
| BR-88-3 | Moving a task into a folded column is the same move as into an open one: the same rules (a blocker reason for Blocked, the "what changed" note) apply. |

### Data and API

None. No table, column, endpoint or migration. Device setting keys: `vms-board-folded-{board}` (a list of statuses).

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-88-01 | At 1,280 px with the sidebar open, a task called "Practise five sample papers before the exam next week and write down the three topics I got wrong" shows in full on its card, with no "…". |
| AC-88-02 | At 1,024, 1,280, 1,440 and 1,920 px every open column is at least 260 px wide. |
| AC-88-03 | At 1,920 px with the sidebar open, all six columns are on screen with no sideways scroll. |
| AC-88-04 | On an ordinary card at 1,280 px, the status menu and ⋮ are on one line. |
| AC-88-05 | Hovering a long step name on a card shows the full Goal › Step path. |
| AC-88-06 | A blocked card shows Get help and Break it down side by side, and is at least 30% shorter than before for the same task. |
| AC-88-07 | The first time I open the board, Completed and Paused are folded strips with their counts. I open Completed, reload, and it stays open. |
| AC-88-08 | I drag a card onto the folded Paused strip: the task is Paused, the count goes up by one, and the strip stays folded. |
| AC-88-09 | I press the **blocked** chip: only the Blocked column shows, open. I clear it: my folded columns are as I left them. |
| AC-88-10 | At 1,280 px the right edge fades and shows a scroll button; pressing it shows the next column; at the end it disappears. |
| AC-88-11 | I move a card to Completed from its status menu while Completed is off screen: the board scrolls to it and the card is at the top. |
| AC-88-12 | With 35 completed tasks, the Completed column shows 20 and "Show all (35)", and its heading count says 35. |
| AC-88-13 | Using only the keyboard I can fold and open a column, scroll the board and move a card. A screen reader reads "Paused, 2 tasks, folded". |
| AC-88-14 | On a phone (360 px) the board is exactly as in V86. |
| AC-88-15 | On the Goals board, nothing is folded at first, and columns are at least 260 px wide (D-88-3 A). |
| AC-88-16 | In Khmer, titles show in full and the new buttons have Khmer names. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 Decide and measure | D-88-1 to D-88-5; measure today's board in a real browser at 1,024, 1,280, 1,440 and 1,920 px (column width, title cut, card height of a blocked card) and record it in this BRD | Numbers confirmed; baseline for AC-88-06 |
| 2 Wider columns, full titles | FR-88-01 to FR-88-05 | Titles readable on every board |
| 3 Calmer cards | FR-88-06 to FR-88-11 | One-line actions, shorter blocked cards |
| 4 Fold and reach | FR-88-12 to FR-88-21 | Folding, edge hint, sticky headings |
| 5 Shorter Completed, checks | FR-88-22 to FR-88-25; tests, Khmer drafts, guide, UAT script | AC-88-01 to AC-88-16 checked |

Phase 2 alone answers the request and can be released on its own, small and safe.

### Tests to add

- `StatusBoard.test.tsx`: fold and open; stored choice; first-time defaults per board; a one-column filter shows the
  column open without changing the stored choice; drop on a folded strip calls `onMove`; `aria-expanded` and the
  spoken names; the per-column limit and **Show all**.
- `TaskBoardCard.test.tsx`: full title (no clamp class from 600 px), step-path tooltip, blocked buttons, order of parts.
- `e2e/taskBoardV88.e2e.ts` (real browser, the V86 seed account): at 1,024, 1,280, 1,440 and 1,920 px, every open
  column ≥ 260 px; for each title `scrollHeight` ≤ `clientHeight` (nothing hidden); status and ⋮ share one line;
  edge button shows and hides; axe has no violations. The V86 phone checks run unchanged.
- Style snapshots in `interface-styles.e2e.ts` updated for the board.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Wider columns mean more sideways scrolling on small laptops | Folding (Completed and Paused start folded), the edge hint and scroll button, and the sidebar rail. At 1,440 px with the rail, the four working columns fit |
| Very long titles make very tall cards | Rare; the wider column keeps a 120-character title to about 5 lines. D-88-5 B is the fallback |
| People think a folded column lost its tasks | The count stays on the strip; one press opens it; folding is per device and never changes data |
| Changing the shared `StatusBoard` changes seven other pages | New behaviour behind props; nothing folded on other boards at first; their existing tests and the style snapshots run in CI |
| Another agent is changing `TasksBoardPage.tsx` or `global.css` | Small, separate blocks; the card moves to its own file; merge `origin/main` before each phase (CLAUDE.md) |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-88-1 to D-88-5; UAT on their own laptop |
| Khmer reviewer | Reviews `docs/km-review-v88.csv` |
| Developer (Claude Code) | Builds phases 1 to 5 on its own branch, tests and documentation |

### Open questions

1. Should folded columns follow the person to other devices (saved on the account)? (Proposed: no in V88; it needs a
   migration. Revisit if people ask.)
2. Should the board open with the sidebar folded to the rail on screens under 1,440 px? (Proposed: no; the person
   already controls the rail, and the choice is remembered.)
3. Should the Waiting column show how long each card has waited? (Proposed: a later BRD with the follow-ups work.)

### Other candidates considered for V88

| Candidate | Why not now |
|---|---|
| Drag a column edge to resize it | More work and harder with a keyboard; fixed 260 px with folding covers the need |
| A "Wide cards" setting | One more setting to learn; full titles at 260 px make it unnecessary |
| Swimlanes by dream or goal | A bigger change to how the board reads; better after V88 is used |
| Limits on work in progress per column | Useful for teams; VMS is mostly personal plans |

## 12. Build Note (23 Dec 2026)

What was built differently from the text above, or needed a choice:

1. **The cause of the cut titles was the step name** (see "Measured in a real browser"). The card's one column is now as
   wide as the card (`minmax(0, 1fr)`), on all eight boards. G-88-2 and the "Title cut after" column in Section 2 were
   worked out from the CSS and are not what the browser did.
2. **The phone board has the same fault and it was left alone.** Under 600 px a step name longer than the card still
   pushes the title past the card's edge. NFR-88-05 says the phone board stays exactly as in V86, so this needs the
   product owner's word. The fix is one CSS rule.
   **Fixed on 24 Dec 2026** with the product owner's go-ahead: the rule now covers every width. Under 600 px the buttons
   and their order are still as in V86.
3. **The gap between columns is 8 px**, not 12 px, so that six columns of 260 px also fit a 1,920 px window that shows a
   page scroll bar (FR-88-05).
4. **The button on the card reads "Break it down"**, as FR-88-08 names it, with "Break into smaller tasks" in its
   tooltip. The usual label is too long to sit beside **Get help** at 260 px. Everywhere else keeps the usual label.
5. **A task blocked three times or more** showed a coloured panel inside the card (a card in a card). On the board it is
   now one sentence, the same two buttons and the obstacle link.
6. **Step and due date share one line**; when the date is long (Khmer, or many days overdue) it takes the next line.
7. **The Completed column has its own order** (last completed first), so a card dropped on a card in it joins the column
   instead of taking that card's place. The limit and this order do not apply on a phone.
8. **Sticky headings (FR-88-20) were already there**: the cards scroll inside the column, under the heading. A browser
   check now guards it.
9. **After a move to a folded column** the board scrolls to the strip and the strip stays folded; only an open column
   shows and highlights the card.
10. **The saved pictures of `interface-styles.e2e.ts` were not made again**: they come from the product owner's computer.

**Measured after the change** (same method as phase 1, short step name, Completed and Paused folded; no title was cut):

| Window | Open column | Text width in a card | Blocked once, before and after (Modern) | Tracker |
|---|---|---|---|---|
| 1,024 px | 260 px | 212 px | 580 to 326 px (44% shorter) | 529 to 338 px (36%) |
| 1,280 px | 260 px | 212 px | 580 to 326 px (44% shorter) | 529 to 338 px (36%) |
| 1,440 px | 260 px | 212 px | 470 to 326 px (31% shorter) | 448 to 338 px (**25%**, under the 30% of AC-88-06) |
| 1,920 px | 374 px | 326 px | 470 to 308 px (34% shorter) | 448 to 321 px (**28%**, under the 30% of AC-88-06) |

Tracker also shows a BLOCKED label on the card (BRD 41 §4.3), which is why it saves less. With a 50-character step name
the card is 326 px as well, against 450 px before (28% shorter), but that 450 px card was cut off at its edge.

**300 tasks, 100 completed, 1,280 px** (from List to a drawn Board, middle of 7 runs, in the test container): 959 ms
before and 652 ms after with the two folded columns; with every column open, 1,102 ms before and 1,038 ms after. No
slower, so NFR-88-04 is met here; it was not measured on a mid-range laptop.

**Phone board:** the position, size, font size and colour of every element, on all six tabs at 360 px, were compared
before and after in Modern, Classic and Tracker, and were the same.

## 13. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-88-1 to D-88-5 | |
