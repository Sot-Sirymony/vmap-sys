# Business Requirements Document

> **Document note:** BRD **V116.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to
> V71.0.0 to V102.1.0. Everything in those documents stays in force unless a requirement below changes it. V116 makes
> the daily pages work **for every person and device**: with a finger on a tablet, with the keyboard alone, with a
> screen reader, and on an enlarged page. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 116 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no topic. This one was chosen **by the coordinator of the documents,
> not by the product owner**, so that V103 to V119, which are written at the same time, do not overlap.
>
> **Checked against** `main` at `656531a8`, by reading the code and by **using the running app** in Chromium with a
> made-up plan (1 dream, 3 goals, 6 steps, 18 tasks, 3 obstacles), in English only. **No real tablet, phone or screen reader was used.**
> Touch was imitated by the browser (820 × 1,180 and 1,180 × 820 px), and an enlarged page by a small window. Each
> finding says **(measured)** or **(code)**. Nothing is built yet.
>
> **Other new documents**, as seen on 25 Dec 2026: V105 and V108 are on `main` as documents, not built. V103, V104,
> V106, V107, V109 to V114 and V115 are open pull requests; V117 to V119 could not be seen. More may reach `main`
> before this one. They are named here in plain text, as drafts.
>
> **Document ID:** BRD_VMS_v116 · **Status:** Decisions D-116-1 to D-116-5
> answered by the product owner (each with option A, 25 Dec 2026); **phases 2 to 4 built** (27 Dec 2026, asked for
> together); Khmer review, a round with real people and devices (BO-116-5), and UAT to do · **Date:** 25 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V116 does |
|---|---|---|
| P-1 | **In a drawer, a change cannot be undone with the keyboard.** After changing the status of a task there, "Undo" shows, but it stands on the page behind, which is hidden from the keyboard and from screen readers **(measured)** | Message and Undo belong to the window that is open |
| P-2 | **After an action, the keyboard loses its place.** Archiving a row and ticking a task on Today put the focus back to the start of the page. From a changed status, Undo is 77 presses of Tab away **(measured)** | The focus goes to the next row; one key presses Undo |
| P-3 | **A form cannot be filled in on a strongly enlarged page.** At 400% the form of a task shows 20 px of its 560 px; title and buttons take the rest **(measured)** | In a low window the bars scroll with the page |
| P-4 | **The order of a list can be changed only by dragging**, on every screen 600 px wide or more **(measured)** | Move up and Move down everywhere, with Undo |
| P-5 | **A tablet gets the small buttons of the computer.** On six pages 349 of 371 controls are smaller than the 44 px of DESIGN.md. On a phone it is 5 of 198 on nearly the same pages **(measured)** | Finger sizes on every touch screen |

**P-1 to P-3 are defects:** part of the people cannot do something that others can. P-4 and P-5 make work harder.

### Before and after

| | Today | After (target) |
|---|---|---|
| Undo after a change in the drawer, with the keyboard | Not reachable | **1 press** |
| Undo after a change of status in the Tasks list | 77 presses of Tab | **1 press** |
| Focus after archiving a row, or ticking a task on Today | Start of the page | **The next row** |
| Part of the task form in view at 400% | 20 of 200 px | **at least 120 px** |
| Part of a page not covered by bars at 400% | 70 of 200 px | **at least 180 px** |
| Ways to change the order without dragging, computer and tablet | 0 | **1, on every list and board with an order** |
| Controls under 44 px on a tablet, six pages | 349 of 371 | **0**, except links inside a sentence |

**No migration and no change of the API is needed.** The product owner chose option A for every
decision in section 5.3 on 25 Dec 2026; building has not been approved yet. Phase 2,
the three defects, is recommended as the first to build.

**Build first, then write more.** Section 11 of V102 advised not to write a V103 before more was built. Since then V97,
V101, V102.1, phases 2 to 4 of V98 and V100, phases 2 and 3 of V99 and phase 2 of V102 have reached `main`. Phases 3 and
4 of V102 have not. The advice still holds: ten newer drafts wait for decisions.

## 2. Project Background

### 2.1 What earlier versions already did

| Version | Done | Left open |
|---|---|---|
| V71, V85, V86, V98 | Buttons of 44 px, cards, status sheet, Move up and Move down, **below 600 px** | Tablets |
| V89 | The Dashboard below 900 px **or with touch** | The other pages |
| V88, V100 | Boards say "Moved to …"; a changed status has Undo | How the keyboard reaches Undo |
| V99 | Save and Cancel always in view in a form | What happens in a low window |
| V101 | Skip link, page names, focus after opening a page | Focus after an action **on** the page |

### 2.2 Messages and Undo (P-1, P-2)

With the keyboard only, at 1,280 × 800 px **(measured)**:

| Action | Where the focus is afterwards | Way to Undo |
|---|---|---|
| Change a status in the Tasks list | On the same status button (good) | 77 × Tab |
| Archive a task from its ⋮ menu | Nowhere: the start of the page | 84 × Tab |
| Archive a goal, after the question | Nowhere: the start of the page | Backwards 2 × Shift + Tab, which nobody is told |
| Press Undo itself | Nowhere: the start of the page | – |
| Tick a task on Today | Nowhere: the start of the page | 28 × Tab |
| Change a status in the drawer of a task | On the same status button (good) | **None:** not found within 120 × Tab |

- The message about the change in the drawer is drawn inside the part of the page that the drawer hides
  (`aria-hidden="true"`). A person with a mouse can still see and press it.
- For the same reason a screen reader should not read this message **(code)**. This was not tried with a real one.
- Every message is a new element that arrives together with its text (`ToastContext.tsx`) **(measured)**. Screen readers
  read such messages less reliably than text that changes in a place that is always there. The boards and the map
  already have such a place (`StatusBoard.tsx`, `VisionMapTree.tsx`); all other messages do not.
- **Close** on a message is 24 × 24 px, and **Undo** is less than 44 px high on a phone as well **(code)**.

### 2.3 An enlarged page (P-3)

WCAG asks that a page still works at 400%. A window of 1,280 × 800 px is then like one of 320 × 200 px. Nothing scrolls
sideways, which is good. But the bars stay:

| Window | Top bar | Bottom bar | Left for the page |
|---|---|---|---|
| 1,280 × 800 px at 200% (640 × 400) | 65 px | 65 px | 270 of 400 px |
| 1,280 × 1,024 px at 400% (320 × 256) | 65 px | 65 px | 126 of 256 px |
| 1,280 × 800 px at 400% (320 × 200) | 65 px | 65 px | **70 of 200 px** |

It was the same on Today, Tasks, Goals, Steps, Obstacles and Vision Map **(measured)**. A real browser window is lower
still, because of its own bars.

The form **Create task** at 320 × 200 px **(measured)**: the title takes 77 px, the buttons 113 px in two rows, of which
the last 10 px are cut off. Between them 20 px are left for a form of 560 px, so a field cannot be seen whole. At
640 × 400 px, 197 px are left. V99 rightly put the buttons in view; it did not think of a low window. A phone held
sideways with its keyboard open is also a low window; this was not tried.

### 2.4 Changing the order (P-4)

| Where | Below 600 px | 600 px and wider |
|---|---|---|
| Tasks, Goals, Steps, Dreams, Vision Areas as a list | Handle, arrow keys, Move up, Move down | **Drag a row** |
| Tasks as a board | Handle with arrow keys | **Drag a card.** The list on the card changes the status only |
| Vision Map | Move up, Move down, Move to… | **Drag a row** |

In the browser the ⋮ menu of a task had only "Edit" and "Archive" in the list, and "Break into smaller tasks", "Edit"
and "Archive" on the board. All 13 cards of the board could be dragged, and none had a handle. The same was true at the
size of a tablet **(measured)**. In the code the handle, the menu entries and the arrow keys exist already, but only for
narrow screens (`StatusBoard.tsx`, `DataTable.tsx`, `VisionMapTree.tsx`).

Dragging as built here is made for a mouse. Some tablets start it with a long press; which ones was not tried.

The baseline (R-19 in V70) asks for a way with the keyboard for everything done with a pointer, and WCAG 2.2 for a way
without dragging (2.5.7). Neither is met here.

### 2.5 Tablets (P-5)

Buttons, lists and links in the main part of the page that are smaller than 44 × 44 px, with touch switched on
**(measured)**. Links inside a sentence are not counted.

| Page | 820 × 1,180 px | 390 × 844 px | Smallest on the tablet |
|---|---|---|---|
| Today | 21 of 42 | 0 of 39 | Links 16 to 21 px high; 9 are under 24 px |
| Tasks | 109 of 109 | 0 of 57 | 25 px high |
| Goals | 47 of 47 | 0 of 25 | ⋮ menu 26 × 26 px |
| Steps | 66 of 66 | 0 of 37 | ⋮ menu 26 × 26 px |
| Obstacles | 41 of 42 | 0 of 28 | ⋮ menu 26 × 26 px |
| A dream on the Vision Map | 65 of 65 | Not counted | – |
| Vision Map, overview | 11 of 12 | 5 of 12 | Tabs 39 px high |

A tablet held sideways (1,180 × 820 px) gave the same numbers on the pages tried, the dream excepted. (The six pages of
the summary are the first six for the tablet; for the phone the overview stands in place of the dream.)

The reason is in the code: the sizes for fingers depend on `max-width: 599.95px`. A query for touch exists
(`TOUCH_QUERY` in `useScreenSize.ts`, from V89), but only the Dashboard uses it.

### 2.6 Small mistakes

| ID | Found |
|---|---|
| S-1 | With **less motion** chosen on the device, a press on "11 done" on Today still slides the page for about half a second **(measured)**. Eight more places in the code slide in the same way without asking for the setting |
| S-2 | The chart "Task diligence and steps done, by week" on the Dashboard has a name but no numbers in words on a computer **(measured)**. The table for it exists since V89, only for touch and small screens |
| S-3 | Single letters are shortcuts (`g`, `n`, `j`, `k`, `o`, `x`). They cannot be switched off **(code)**. For people who speak to their computer, a word can press several of them |

### Strengths (keep)

- Below 600 px nearly every control is large enough, and nothing scrolls sideways, from 320 px to 640 px.
- Changing a status keeps the focus on its button. A drawer gives the focus back when it closes **(code)**.
- Arrow keys, Enter, and `j` and `k` work in lists; the board says out loud where a card went.
- Cards on a board can already change their status without dragging.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-116-1 | Everything can be done without a mouse | The five daily tasks of section 6.5 are done with the keyboard alone, in an automatic test |
| BO-116-2 | A mistake is undone by everybody | Undo is one key away after each action that offers it |
| BO-116-3 | Enlarged pages are usable | A task is created at 400% in a window of 1,280 × 800 px |
| BO-116-4 | A tablet is as easy as a phone | 0 controls under 44 px on the pages in scope with touch |
| BO-116-5 | It works for real people | One person with a screen reader and one with a tablet finish the round of section 6.5 without help |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Today, Tasks, Goals, Steps, Dreams, Vision Areas, Obstacles, the page of a dream on the Vision Map, and the drawer of
  a record: touch, keyboard, spoken messages, enlarged pages.
- All windows and forms built on the shared parts, and all messages: these parts are the same on every page.
- S-1 to S-3.

**Out of scope**

| Topic | Where |
|---|---|
| Phones below 600 px | V85, V86, V98 (built) |
| Page names, skip link, focus after opening a page | V101 (built) |
| Selecting several on a phone; keys for status, priority and date | V103 (draft) |
| Coach and admin pages; settings pages | V104, V105, V119 |
| Contrast, text sizes, height of buttons on a **computer** | V105 (draft) |
| "Move to…" and the structure of the Vision Map | V115 (draft) |
| Moving dates on the Timeline | V49 (keys exist), V112 |
| The layout of the Dashboard and its charts | V102 phase 4 |

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-116-1 | One place for messages that is always read out, and Undo with one key |
| DL-116-2 | One rule for the focus after an action, used by all lists |
| DL-116-3 | Bars and windows for low windows |
| DL-116-4 | Move up and Move down on every screen |
| DL-116-5 | Finger sizes for touch screens of every width |
| DL-116-6 | Tests, CHANGELOG, User Guide ("With the keyboard", "With a screen reader"), Khmer drafts (`docs/km-review-v116.csv`), `docs/UAT_V116.md` |

## 5. Assumptions & Constraints

### Assumptions

- Some people use VMS on a tablet, with the keyboard only or with a screen reader. How many is not known; VMS does not
  count it, and this document does not propose to.
- A laptop with a touch screen and a mouse counts as a computer. The browser says which one is the main way to point.

### Constraints

- The stack does not change. No new library.
- No migration, no new or changed call of the server. The calls for the order exist
  (`/tasks/reorder`, `/steps/reorder`, `/goals/reorder`, `/dreams/reorder` and `/vision-areas/reorder`).
- The density and look on a computer with a mouse stay as they are.
- What the device tells the browser is used only for the layout. It is not stored and not sent.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

The product owner chose the recommended option A for every decision on 25 Dec 2026. Building has not been approved yet.

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-116-1 | How much of this to build? | **A.** All, in three building phases, the defects first. **B.** Only phase 2 (P-1 to P-3). | **A**, with a stop after phase 2 | **A** (recommended; chosen by the product owner) |
| D-116-2 | How is Undo reached with the keyboard? | **A.** The key `u`, on every page and in an open window, except while typing. The message says so. V103 proposes the same key for its lists. **B.** The focus jumps to Undo after each action. | **A**: B takes people away from their work after every change | **A** (recommended; chosen by the product owner) |
| D-116-3 | Who gets the large buttons? | **A.** Every device whose main pointer is a finger, at any width, and every screen under 600 px as today. **B.** Every screen under 900 px, without looking at touch. | **A**: B makes small windows on a computer larger and leaves out a tablet held sideways | **A** (recommended; chosen by the product owner) |
| D-116-4 | How is the order changed without dragging? | **A.** Move up and Move down in the ⋮ menu, as on a phone, also with Alt + ↑ and Alt + ↓ on the row. **B.** A handle on every row, as on the phone board. | **A**: people know it from the phone, and no row gets a further button | **A** (recommended; chosen by the product owner) |
| D-116-5 | What happens to the bars in a low window? | **A.** Below a height of 480 px the top bar, the bottom bar and the buttons of a form scroll with the content. **B.** They stay, but become thinner. | **A**: at 200 px even thin bars take half | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision.

### 6.1 WP1 Messages and Undo

| ID | Requirement |
|---|---|
| FR-116-01 | Messages stand in one place that is always on the page, also before the first message, and is never hidden by an open window, drawer or menu. A window keeps the focus inside, but Undo in the message can be reached from it. |
| FR-116-02 | Each message is read out once: confirmations when the reader is free, errors at once. A move on a board or on the map is not read twice. |
| FR-116-03 | `u` presses **Undo** of the newest message that offers one, on every page and in an open window or drawer. It does nothing while the person types or a menu is open. |
| FR-116-04 | A message with Undo ends, for screen readers and in the tooltip of the button, with "Press u to undo". The list of keys (`?`) names it. |
| FR-116-05 | How long a message stays is not changed (V41, V71, V100). A message that goes by itself waits while the mouse or the focus is on it. |
| FR-116-06 | On touch screens **Undo**, other actions and **Close** of a message are at least 44 × 44 px. |

### 6.2 WP2 The focus stays

| ID | Requirement |
|---|---|
| FR-116-07 | When a row, card or line goes away because of an action (archive, done, moved out by a filter, restored), the focus goes to the next one, else the one before, else the heading of the list. |
| FR-116-08 | After **Undo** the focus goes to the record that came back when it is on the page, else it follows FR-116-07. |
| FR-116-09 | FR-116-07 and 08 hold only when the focus would be lost. When the person has already gone on, nothing moves. The page scrolls only when the new place is out of view. |
| FR-116-10 | The same after an action on several, after the question window of an archive, and in the drawer. |
| FR-116-11 | One shared rule does this for `DataTable`, `StatusBoard`, the map and Today. |

### 6.3 WP3 Low windows

| ID | Requirement |
|---|---|
| FR-116-12 | In a window lower than 480 px, the top bar and the bottom bar take their place in the page and scroll with it. The menu can be reached at the top and at the end of the page. |
| FR-116-13 | In such a window, a form or other window fills the screen, and its title and buttons scroll with the fields. Nothing is cut off. |
| FR-116-14 | When the keyboard of a phone is open, the height above it counts. The bar with Save then stays only when at least 160 px are left for the fields; else it scrolls (changes FR-99-01 for this case). |
| FR-116-15 | A field that gets the focus is never covered by a bar. |

### 6.4 WP4 Order without dragging

| ID | Requirement |
|---|---|
| FR-116-16 | **Move up** and **Move down** stand in the ⋮ menu on every screen, in all lists that can be reordered, on the Tasks board and on the map, where the present order allows it. They are hidden for the first and last. |
| FR-116-17 | With the focus on a row or card, Alt + ↑ and Alt + ↓ do the same. |
| FR-116-18 | The message says the new place: "Moved up. Now 2 of 5." It has **Undo**. The focus stays on the moved row. |
| FR-116-19 | When a list is sorted by another column, the menu shows one line in place of the two: "Sort by Order to change the order". |
| FR-116-20 | On the map these entries use the same rules as **Move to…** of V115, whichever is built first. |
| FR-116-21 | Dragging stays for people who like it. |

### 6.5 WP5 Touch, and small mistakes

| ID | Requirement |
|---|---|
| FR-116-22 | On every device whose main pointer is a finger, all controls on the pages in scope are at least 44 × 44 px to touch, except links inside a sentence. The visible part may be smaller. Areas do not overlap. |
| FR-116-23 | The table stays a table on a tablet. Its rows become higher; V96 and V97 (width of the title) stay. |
| FR-116-24 | One query for touch is used everywhere (`TOUCH_QUERY`), and a test fails when a page asks only for the width to decide the size of a control. |
| FR-116-25 | Everything that slides asks for less motion first, on the device and in Appearance (S-1). |
| FR-116-26 | Where a chart stands on a page in scope, "As a table" is offered on every screen, and the name of the chart ends with its latest value (S-2). When V102 phase 4 replaces the chart, this holds for the new one. |
| FR-116-27 | The list of keys (`?`) has a switch **Single-letter keys**, on by default. It is kept on the device (S-3). Ctrl + K, Alt + ↑ and Alt + ↓ go on working. |
| FR-116-28 | An automatic round does five daily tasks with the keyboard alone: create a task, change its status in the list and in the drawer, archive it and undo, change the order, tick a task on Today and undo. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-116-01 | WCAG 2.2 AA on the pages in scope, among them 1.4.10 Reflow, 2.1.1 Keyboard, 2.1.4 Character Key Shortcuts, 2.4.3 Focus Order, 2.4.11 Focus Not Obscured, 2.5.7 Dragging Movements, 2.5.8 Target Size and 4.1.3 Status Messages. |
| NFR-116-02 | On a computer with a mouse, in a window at least 480 px high, the pages look as before, except for the new menu entries. Checked with pictures. |
| NFR-116-03 | No page in scope scrolls sideways from 320 px. |
| NFR-116-04 | Light and dark mode and all interface styles follow DESIGN.md. |
| NFR-116-05 | All new texts exist in English and as Khmer drafts, also the texts that are only read out. |
| NFR-116-06 | The size of the sign-in page (V100) does not grow by more than 2 KB. |

### Business rules

| ID | Rule |
|---|---|
| BR-116-1 | Whatever can be done by dragging can be done from a menu and with the keyboard. |
| BR-116-2 | An action never leaves the keyboard without a place. |
| BR-116-3 | What a message offers can be used by everybody who is told about it. |
| BR-116-4 | Width decides the layout; touch decides the size of controls. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server and API | None |
| Browser | Messages, focus, bars, menus, sizes; one setting on the device (FR-116-27) |
| Baselines | `openapi.json` and `mcp.json` stay as they are |

### Example: ticking a task on Today, with the keyboard

> The focus is on "Complete Call the bank". The person presses the space bar.
> The task goes away. The focus is on "Complete Compare three offers", the next one.
> Read out: "Done: Call the bank. Press u to undo."
> The person presses `u`. "Call the bank" is back, with the focus on it.

### Example: the ⋮ menu of the second of five tasks

> Edit
> Move up
> Move down
> Archive

## 8. User Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-116-01 | I change the status of a task in its drawer and press `u`: the old status is back, and the drawer is still open. | FR-116-01, 03 |
| AC-116-02 | With a screen reader I hear once what an action did, in a list, in a drawer and on the board. | FR-116-01, 02 |
| AC-116-03 | I archive the third task of a list with the keyboard: the focus is on the next task. After Undo it is on the task that came back. | FR-116-07, 08 |
| AC-116-04 | I tick a task on Today with the space bar: the focus is on the next task. | FR-116-07 |
| AC-116-05 | While I type a title, the letter `u` is only a letter. | FR-116-03 |
| AC-116-06 | At 400% in a window of 1,280 × 800 px I create a task with title, step and date, and I see each field whole while I fill it in. | FR-116-12 to 15 |
| AC-116-07 | At 100% the bars and the buttons of a form stay in view as before. | NFR-116-02 |
| AC-116-08 | On a computer I move a task up, from the menu and with Alt + ↑, and hear its new place. | FR-116-16 to 18 |
| AC-116-09 | On the Tasks board I change the order within a column without dragging. | FR-116-16 |
| AC-116-10 | On a tablet, upright and sideways, I hit each ⋮, status and tick box with my finger at the first try. | FR-116-22 |
| AC-116-11 | On my computer the lists look as they did before. | NFR-116-02 |
| AC-116-12 | With "Reduce motion" on, "11 done" on Today jumps to the list without sliding. | FR-116-25 |
| AC-116-13 | I read the numbers of the progress chart as a table on a computer. | FR-116-26 |
| AC-116-14 | I switch off the single-letter keys: `n` and `u` do nothing, Ctrl + K still opens Search. | FR-116-27 |
| AC-116-15 | All of this works in Khmer. | NFR-116-05 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-116-1 to D-116-5 | – |
| 2 The defects | WP1, WP2, WP3 | Medium |
| 3 Order | WP4 | Small |
| 4 Touch | WP5, and a round with real people (BO-116-5) | Medium |

### Order with the other documents

| Order | Build | Why |
|---|---|---|
| 1 | V102 phase 3 (pull request 88 is open), then the rest of V102 | Approved |
| 2 | **V116 phase 2** | Defects; small, shared parts that later work can use |
| 3 | V103, with **V116 phase 3** | The same rows, menus and messages. `u` is built once |
| 4 | V115, using the menu entries of V116 phase 3 | The same menu on the map |
| 5 | **V116 phase 4**, best after the height of buttons is decided in V105 (D-105-2) | The same style rules |

V103 and V115 are drafts too, so this order holds only for those the product owner approves. V116 needs none of them.

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `context/ToastContext.tsx`, `components/layout/GlobalShortcuts.tsx`, `ShortcutHelp.tsx`; a shared focus rule for `DataTable.tsx`, `StatusBoard.tsx`, `TodayRow.tsx`, `tree/useTreeMutations.ts`; `Modal.tsx`, `CrudModalForm.tsx`; the bars in `styles/global.css` |
| 3 | `DataTable.tsx`, `StatusBoard.tsx`, `RowActionsMenu.tsx`, `VisionMapTree.tsx`; the pages that pass `reorder` |
| 4 | `hooks/useScreenSize.ts`, `styles/global.css`, `theme.ts`; `DaySummary.tsx` and the other sliding places; `GrowthProgressChart.tsx` |

`global.css` and `DataTable.tsx` are touched by other agents. The changes stay small, and `main` is merged first.

### Tests to add

- Unit: a message with a window open; `u` while typing, in a menu, with two messages; the focus rule for first, middle,
  last and only row; Move up and Move down at both ends and in another sorting; the switch for the keys.
- Browser: section 2.2 again, with presses counted; the form and six pages at 320 × 200, 320 × 256 and 640 × 400 px; the
  sizes of section 2.5 with touch at 820 × 1,180 and 1,180 × 820 px; FR-116-28.
- By hand (`docs/UAT_V116.md`): NVDA or VoiceOver; one iPad and one Android tablet; one phone held sideways with the
  keyboard open. An automatic test cannot replace these.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| The screen reader reads too much, or the same twice | One place for messages; FR-116-02 has a test, and the round by hand decides |
| `u` is pressed by mistake | It undoes only the newest action, it can be done again, and the keys can be switched off |
| The focus jumps when nobody expects it | Only when it would be lost (FR-116-09) |
| A window on a computer is made low by chance, and the bars go | The limit of 480 px lies below common laptop windows at 100%; checked at 1,280 × 600 px |
| Higher rows show fewer records on a tablet | Only the area to touch grows where there is room; V96 and V97 stay |
| Laptops with a touch screen get large buttons | The main pointer counts, not whether touch exists |
| V103, V105 and V115 change the same files | The order above; small pull requests |
| It passes the tests but not in real life | BO-116-5 is part of phase 4, not left for later |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-116-1 to D-116-5; accepts each phase |
| UAT testers | One person who uses a screen reader; one who works with the keyboard only or with an enlarged page; one with a tablet |
| Khmer reviewer | Checks the new texts, also those that are only read out |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V116

| Candidate | Why not now |
|---|---|
| Swiping a row to archive or finish it | Hidden, easy to trigger by mistake, and again needs another way |
| Long press to drag on tablets | Move up and Move down do the same, more surely |
| Cards in place of tables on tablets | Tables fit; people would see fewer records |
| VMS speaks or listens by itself | The device already does this, in the person's own voice and settings |
| The 5 small controls of the Vision Map overview on a phone (tabs 39 px high) | FR-116-22 covers them, because a phone is a touch screen too |
| Counting who uses a screen reader | A browser does not say it, and it is private |
| A statement about accessibility, checked by an outside expert | Useful once phase 4 is done |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-116-1 to D-116-5: option A; building not started yet | 25 Dec 2026 |
