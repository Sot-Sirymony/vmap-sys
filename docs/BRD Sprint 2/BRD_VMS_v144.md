# Business Requirements Document

> **Document note:** BRD **V144.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v143.md](BRD_VMS_v143.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's two samples of 31 Dec 2026, "Tasks — Modern Kanban Board" (`VisionMap-TaskBoard.html`
> and source) and "Tasks — Modern List View" (`VisionMap-TaskList.html` and source).
>
> **Changes to earlier rules :** the **look** of the board
> columns and cards (BRD 41 §4.3, BRD 88) and of the Tasks list table (BRD 96, 100, 103). No rule about what is saved,
> counted, filtered, ordered or allowed changes.
>
> **Checked against** `main` at `3e6f8d79` by reading `TasksBoardPage.tsx`, `TaskBoardCard.tsx`, `StatusBoard.tsx`,
> `DataTable.tsx`, `ListToolbar.tsx`, `QuickAddRow.tsx`, `SummaryStrip.tsx`, `TaskFormFields.tsx` and `DESIGN.md`. The
> samples were opened in a browser. The running app was not.
>
> **Document ID:** BRD_VMS_v144 · **Status:** built (phases 1 to 3), UAT pending ([UAT_V144.md](../UAT_V144.md)); option A of all ten decisions, accepted by the product owner on 31 Dec 2026 · **Date:** 31 Dec 2026

---

## 1. Executive Summary

The **Board** and **List** views of the Tasks page (`/tasks`) get one calm, modern look: columns with their own colour
and icon, clearer task cards, and a cleaner table with a fixed header. A few small shortcuts are added.

- **Business Objective:** a person reads a task and acts on it faster, and both views feel like one product.
- **Project Scope:** the Board and List views of the Tasks page. Front end only.
- **Guarantee:** no change to business logic, API, database, permissions, counts, filters or ordering (section 7).
- **Key Stakeholders:** product owner, all users, developer.

## 2. Project Background

### 2.1 What the page does today and the samples ask for

Most of what the samples list already works. It is **kept**, not built again.

| Sample feature | Today | V144 |
|---|---|---|
| Drag between columns, reorder cards and rows | Works, with Move up / Move down and Undo | Keep |
| Create, edit, open a task | Form and record window | Keep |
| Quick add with step, title, due date | Works | Keep; new look (WP1) |
| Change priority, status, due date in place | Works in both views | Keep; new look |
| Folding columns | Works; Completed and Paused start folded | Keep |
| Search and filters (area, dream, goal, step, owner, status, priority, rank, due dates, overdue, follow-ups) | Works, kept in the address | Keep. The sample's four filters are not a replacement |
| Board, List, This week's plan | Works; the choice is remembered | Keep |
| Bulk change (status, priority, date, week, archive) | Works, with Undo | Keep |
| Choose columns, sort, rows per page | Works | Keep |
| Phone: one column by tabs; rows as cards | Works | Keep |
| Dark mode | Works, app-wide | Keep |
| Column colour, icon and quick-create button | **Missing** | **Add** (WP2) |
| View button on a card and a row | Title opens the task; no eye button | **Add** (WP3, WP4) |
| Fixed table header | **Missing** | **Add** (WP4) |
| Owner with avatar in the list | Name only | **Add** (WP4) |
| Shared path above the table | Path repeats on every row | **Add** (WP4) |
| Compact density button on the list | Only the app-wide Appearance setting | **Add** (WP5, D-144-7) |

### 2.2 Prototype behaviour that must **not** be copied

The samples are pictures of the design with a small demonstration script. The script breaks rules of the app.

| Sample script | Rule it would break |
|---|---|
| Saves tasks in the browser | Tasks are saved on the server, for the signed-in person only |
| Moves a task to Blocked with no question | A blocked task needs a blocker reason (business rule 6) |
| Moves out of Blocked silently | The app asks what changed (BL-FR-27) |
| Sets progress to 100% on Completed and to 0% on leaving it | Progress and its log follow the existing server rules |
| Typing 100% sets Completed; other values are capped at 99% | Status and progress follow the existing rules |
| Picks today's top 3 on the Tasks page | The top 3 is planned on Today; Tasks only shows and scores it |
| Own search, four filters, rows per page 5 / 10 / 20 | Existing search, filters and 5 / 10 / 25 / 50 stay |
| Own header, theme switch, Assistant and Report an issue | These belong to the app frame |
| Fixed counts (476, 288, 183 …) and rebuilt task cards | All numbers and records come from the server |

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-144-1 | A column is recognised without reading its name | Columns with their own icon and colour | 6 of 6 |
| BO-144-2 | Add a task where it belongs | Presses from a column to a form with that status set | 1 |
| BO-144-3 | Long lists stay readable | Column names visible while the list scrolls | always |
| BO-144-4 | Less repeated text in the list | Times a shared path shows on a page of rows | 1 |
| BO-144-5 | Nothing else changes | Changes to saved data, counts, filter results, order or requests | **0** |

## 4. Project Scope & Deliverables

**In scope:** the Board and List views of `/tasks` on computer, tablet and phone; light and dark mode; every interface
style; English and Khmer.

**Out of scope:** This week's plan; the record window and task form (except setting the first status, FR-144-09); Today's
top 3 rules; the summary buttons (BRD 143); other boards and tables; the app header and sidebar; any server change.

| WP | Work package |
|---|---|
| WP1 | Page chrome: toolbar and quick-add card |
| WP2 | Board columns |
| WP3 | Task cards |
| WP4 | List table |
| WP5 | List density |

| ID | Deliverable |
|---|---|
| DL-144-1 | The new Board and List look |
| DL-144-2 | Tests, `DESIGN.md`, `CHANGELOG.md`, `USER_GUIDE.md`, `docs/UAT_V144.md`, `docs/km-review-v144.csv`, Khmer texts |

## 5. Assumptions, Constraints & Decisions

`CLAUDE.md` asks for the product owner's agreement before departing from `DESIGN.md`. The product owner
accepted **Proposed** (option A) for all ten on 31 Dec 2026.

| ID | Question | Proposed | Alternative |
|---|---|---|---|
| D-144-1 | The samples recommend **Board** as the default view. Today a new person gets **List** | **A.** No change. The person's last choice is remembered | B. Board for people with no saved choice |
| D-144-2 | Colours `#315AD6`, `#F6F8FC`, `#EDF1F8`, `#162540` | **A.** Use them on Tasks in Modern with its default accent only, as tokens with dark values (as BRD 131, 135). Other styles, accents, background tones and High contrast keep theirs | B. Keep the app's colours and take only the layout |
| D-144-3 | Font | **A.** Inter in the same case as D-144-2; a font the person chose is kept. Table text 14px and headers 12px, the tokens nearest to the sample's 13px and 11–12px | B. Nunito Sans as `DESIGN.md` |
| D-144-4 | Column colours: the sample adds purple for Paused | **A.** The colours of the existing status chips, so one status has one colour everywhere | B. The sample's six colours |
| D-144-5 | Corners: card 12px, column 14px | **A.** As the sample, a named exception in Modern | B. 12px for both |
| D-144-6 | Quick-create button: which columns | **A.** All except Completed | B. All six, as the sample |
| D-144-7 | Compact density on the list | **A.** A **Standard / Compact** control in View for the Tasks list, starting from Appearance, as the Vision Map tree has | B. Appearance only; no new control |
| D-144-8 | Priority shown on a card | **A.** At the top beside the code, as the sample | B. Stays at the foot |
| D-144-9 | Status control on a card | **A.** Keeps the same choices and questions, drawn as the sample at the foot | B. No change |
| D-144-10 | Progress by editing on a card or row (sample: "update completion percentages") | **A.** Not added. Progress is changed where it is today | B. A new in-place control, using the progress log as the phone sheet does |

**Assumptions:** no new library, endpoint or migration. **Constraint:** `TasksBoardPage.tsx` is about 1,100 lines, so new
parts go into their own files under `components/tasks/`.

## 6. Functional Requirements

### 6.1 WP1: page chrome

| ID | Requirement | Priority |
|---|---|---|
| FR-144-01 | The view switch shows an icon and the word for Board, List and This week's plan, with the chosen one raised. | Should |
| FR-144-02 | Search, Filters, Columns (list only) and the hidden note keep their behaviour and take the sample's look. | Should |
| FR-144-03 | Quick add is one card: Step, title, due date, **Add**. It keeps its rules: all three are needed; defaults are priority Medium, status Not Started, owner the signed-in person; on a phone it stays one line until a title is typed. | Must |
| FR-144-04 | Today's top 3 keeps its content, its link to Today and its scoring, in the sample's one-line card. | Could |

### 6.2 WP2: board columns

| ID | Requirement | Priority |
|---|---|---|
| FR-144-05 | Each column head shows: status icon (the one on the status chip), name, count in a tinted badge, quick-create button, fold button. | Must |
| FR-144-06 | The column has a light surface and a thin edge; the colour of its status is on the icon and badge (D-144-4). No coloured side stripes. | Must |
| FR-144-07 | The count is the number today: the cards of that status that pass the search and filters. | Must |
| FR-144-08 | A folded column shows icon, count and name, opens on a press and still takes a dropped card. Which columns start folded, and remembering the choice, do not change. | Must |
| FR-144-09 | Quick create opens the existing **Create task** form with that column's status chosen. Everything else starts as today. All existing checks apply; choosing Blocked asks for the reason before saving. Cancel creates nothing. | Should |
| FR-144-10 | If a step, goal or dream is missing, quick create leads there first, as **Create task** does today. | Must |
| FR-144-11 | An empty column shows a dashed drop area with "Drop tasks here"; pressing it does what quick create does, where the column has it. | Could |

### 6.3 WP3: task cards

| ID | Requirement | Priority |
|---|---|---|
| FR-144-12 | Card order: code and priority, ⋮; title; step; due date with a calendar icon; progress bar with percent; status, view button, owner circle. | Must |
| FR-144-13 | The title is semibold and never cut (BRD 88). The full goal › step path stays in the tooltip and for screen readers. | Must |
| FR-144-14 | Nothing on a card is removed: blocker reason, Blocked label where the style has one, **Get help**, **Break it down**, obstacle and ideal partner links, repeated-block note, follow-up mark, checklist count, archived word, save notes. | Must |
| FR-144-15 | Overdue and blocked stay visible in words or an icon as well as colour. | Must |
| FR-144-16 | The view button opens the same record window as the title. Its name is "View task". Its icon is an "open larger" mark, not the sample's eye: every card and row already has an eye that hides the record (V102.1). | Should |
| FR-144-17 | Priority and due date are still changed on the card; locked for completed or archived tasks as today. | Must |
| FR-144-18 | Drag and drop, drop on a card to reorder, Move up / Move down, the keyboard moves and "Show all" on Completed work as today. | Must |

### 6.4 WP4: list table

| ID | Requirement | Priority |
|---|---|---|
| FR-144-19 | Rows have thin dividers and a hover tint. Columns stay: select, Order, Task, Owner, Due, Priority, Rank, Status, Progress, Hours, Action. | Must |
| FR-144-20 | On a computer and tablet the header row stays visible while the rows scroll, without breaking the sideways scroll of the table. | Should |
| FR-144-21 | Owner shows a circle with initials and the name. | Should |
| FR-144-22 | When every row shown on the page has the same area › dream › goal path, the path shows once above the table, with the same links, and each row shows its step. Otherwise each row shows its full path as today. | Should |
| FR-144-23 | Action shows the view button and the ⋮ menu. The menu keeps all its items. | Should |
| FR-144-24 | Progress is a slim bar with its percent; Hours stay "actual / estimated h", right aligned with equal-width figures. | Could |
| FR-144-25 | Sorting (default: Order, ascending), drag to reorder and its "sort by Order" message, selection across pages, bulk changes with their questions and Undo, paging and the page in the address do not change. | Must |
| FR-144-26 | On a phone the existing task cards are kept (BRD 86), with the new colours, corners and type. | Must |

### 6.5 WP5: density

| ID | Requirement | Priority |
|---|---|---|
| FR-144-27 | **Standard / Compact** changes row height and padding only; no column or text is removed. The choice is kept on the device. Until chosen it follows Appearance. | Could |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-144-01 | **No business logic change.** Nothing in `backend/`, `api/`, `hooks/` that save or load, `utils/` rules, permissions or database changes. In the page, only layout, and passing the column's status to the form (FR-144-09), may change. |
| NFR-144-02 | The same actions send the same requests with the same content as before. No new request is made to draw either view. |
| NFR-144-03 | Changes to shared parts (`StatusBoard`, `DataTable`, `ViewToggle`, `QuickAddRow`) are turned on by the Tasks page. The other boards and lists look and behave as before. |
| NFR-144-04 | WCAG 2.2 AA in light, dark, every style and accent; never colour alone; visible focus; targets 44px where the pointer is a finger. |
| NFR-144-05 | Nothing below 12px (13px Khmer). No page scrolls sideways at 320px or 200% zoom; only the board and table scroll inside their frames. |
| NFR-144-06 | No new library and no hard-coded colour or size in components. Page download limits hold. New-code coverage at least 80%. |

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-144-01 | With the same data, every count and every filtered list equals the one before the release, in both views | FR-144-07, 25, NFR-144-02 |
| AC-144-02 | Each of the six columns has its icon, colour, count and fold button; all but Completed have **+** | FR-144-05, 06 |
| AC-144-03 | I press **+** on Waiting: the form opens with status Waiting; saved, the card is in Waiting | FR-144-09 |
| AC-144-04 | I press **+** on Blocked and try to save without a reason: I am told to give one | FR-144-09 |
| AC-144-05 | I drag a card to Blocked: I am asked for the reason. I drag it out: I am asked what changed | FR-144-18, NFR-144-01 |
| AC-144-06 | A blocked card still offers Get help and Break it down | FR-144-14 |
| AC-144-07 | The eye and the title open the same window; closing returns me to the same place | FR-144-16, 23 |
| AC-144-08 | I scroll a list of 50 rows and still see the column names | FR-144-20 |
| AC-144-09 | With tasks of one goal the path shows once; with two goals each row shows its path | FR-144-22 |
| AC-144-10 | I select tasks on two pages, change the status, then Undo: all return | FR-144-25 |
| AC-144-11 | A change in List shows in Board without a reload | FR-144-25 |
| AC-144-12 | At 360px, in dark mode and in Khmer, both views are readable and usable | NFR-144-04, 05 |
| AC-144-13 | Goals, Steps and the other boards look as before | NFR-144-03 |

## 9. Project Timeline and Deliverables

| Phase | Work | Check |
|---|---|---|
| 0 Decide (done) | Product owner accepts option A of D-144-1 to D-144-10 | Written in section 5 |
| 1 Board | WP2, WP3, tokens | Component tests; existing board tests pass |
| 2 List | WP4, WP5 | Component tests; existing table tests pass |
| 3 Chrome and check | WP1; six widths, dark, styles, keyboard, Khmer | Browser tests, documents, UAT |

**Tests:** existing tests of behaviour (moves, blocker questions, order, bulk, filters) keep their checks. Only how they
find an element may change.

## 10. Risks and Mitigation Strategies

| Risk | Impact | Mitigation |
|---|---|---|
| The sample script is copied | Rules such as the blocker reason are lost | Section 2.2; AC-144-05 |
| Shared parts change other pages | Goals, Steps and others look different | NFR-144-03; AC-144-13 |
| A fixed header breaks row drag or sideways scroll | Reorder stops working | Browser test of both together |
| The shared path is read as covering hidden pages | A person misreads where a task belongs | It is worked out from the rows on screen only (FR-144-22) |
| New colours are weak in dark or other styles | Poor contrast | D-144-2 limits them; contrast test on the tokens |
| Cards grow taller | Fewer tasks on screen | Compare card heights with today in phase 1; no card taller than today |

## 11. Project Team

| Role | Responsibility | Name |
|---|---|---|
| Product owner | Decisions, acceptance, sign-off | |
| Developer | Build and test | |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |
