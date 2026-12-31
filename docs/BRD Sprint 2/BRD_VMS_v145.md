# Business Requirements Document

> **Document note:** BRD **V145.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v144.md](BRD_VMS_v144.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request of 31 Dec 2026 to improve the Vision, Dream, Goal and Step pages so that they
> match the sample style used on the Tasks page. The samples are the two named in BRD V144 ("Tasks — Modern Kanban
> Board" and "Tasks — Modern List View"), as built there.
>
> **Changes to earlier rules:** only the **look** of the Board and List views of the four pages, and a new **+** on
> some board columns. No rule about what is saved, counted, filtered, ordered or allowed changes.
>
> **Checked against** `main` at `278d9cc` by reading `VisionAreasPage.tsx`, `DreamsPage.tsx`, `GoalsPage.tsx`,
> `StepsPage.tsx`, `areaColumns.tsx`, `VisionAreaBoardCard.tsx`, `TasksLook.tsx`, `tasks-page.css`, `StatusBoard.tsx`,
> `DataTable.tsx`, `ViewToggle.tsx` and `QuickAddRow.tsx`. The running app was not opened.
>
> **Document ID:** BRD_VMS_v145 · **Status:** option A of all nine decisions, accepted by the product owner on 31 Dec 2026; phase 1 (Goals) built, UAT pending ([UAT_V145.md](../UAT_V145.md)) · **Date:** 31 Dec 2026

---

## 1. Executive Summary

The Tasks page got a calm, modern look in V144. The **Vision Areas** (`/vision-areas`), **Dreams** (`/dreams`),
**Goals** (`/goals`) and **Steps** (`/steps`) pages still have the older one. V145 gives all four the same look, so a
person moving from a vision area down to a task reads one product.

- **Business Objective:** the same thing looks and sits in the same place on all five planning pages.
- **Project Scope:** the Board and List views of the four pages. Front end only.
- **Guarantee:** no change to business logic, API, database, permissions, counts, filters or ordering (section 7).
- **Key Stakeholders:** product owner, all users, developer.

## 2. Project Background

### 2.1 What the four pages have today, compared with Tasks

| Part | Tasks (V144) | Vision Areas, Dreams, Goals, Steps today | V145 |
|---|---|---|---|
| Summary filter buttons | Icon, label, count (V143) | The same | Keep |
| Search, filters, sort, bulk changes, Undo | Work | Work | Keep |
| Own colours and Inter in Modern | Yes | No | **Add** (WP1) |
| View switch with icons, chosen view raised | Yes | Words only | **Add** (WP1) |
| Quick add as one card | Yes | Goals and Steps have the row, older look; Vision Areas and Dreams have none | **Restyle** Goals and Steps (WP1) |
| Column icon, colour, count badge | Yes | Plain heading | **Add** (WP2) |
| Quick-create **+** and empty drop area | Yes | No | **Add** where possible (WP2) |
| Card: code and priority on top, view button, status at foot | Yes | Title and lines of text, "Move to status" select | **Add** (WP3) |
| Fixed table header | Yes | No | **Add** (WP4) |
| View button on a row | Yes | Title opens the record | **Add** (WP4) |
| Shared path above the table | Yes | Path repeats on every row | **Add** on Dreams, Goals, Steps (WP4) |
| Progress as slim bar with percent | Yes | Bar, or none on Dreams | **Restyle** (WP4) |
| Standard / Compact on the list | Yes | Only the app-wide setting | **Add** (WP5) |

### 2.2 What differs between the pages and must be kept

| Page | Statuses (board columns) | Special content that stays |
|---|---|---|
| Vision Areas | Active, Paused, Completed, Archived (when shown) | Dream and goal counts, progress, next target, Add dream, overdue mark, first-area guide, AI assistant |
| Dreams | Idea, Active, Paused, Completed, Archived (when shown) | Picture, moonshot and schedule-overrun marks, Current dream, type, rank, decision check, dream guide, AI assistant |
| Goals | Not started, In progress, Waiting, Blocked, Paused, Completed | Moonshot and overrun marks, steps done, life area, blockers, Streamline mark, synergy links |
| Steps | Not started, In progress, Waiting, Blocked, Paused, Completed | Sequence, task count, complex-without-tasks prompt, backup path, Streamline mark, gap notes |

The pages do not get task-only parts: owner, hours, today's top 3, or This week's plan.

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-145-1 | The four pages look like Tasks | Pages with the V144 columns, cards and table | 4 of 4 |
| BO-145-2 | A column is recognised without reading its name | Columns with their status icon and colour | all |
| BO-145-3 | Add a record where it belongs | Presses from a Dreams, Goals or Steps column to a form with that status | 1 |
| BO-145-4 | Less repeated text in lists | Times a shared path shows on a page of rows | 1 |
| BO-145-5 | Nothing else changes | Changes to saved data, counts, filter results, order or requests | **0** |

## 4. Project Scope & Deliverables

**In scope:** the Board and List views of `/vision-areas`, `/dreams`, `/goals` and `/steps` on computer, tablet and
phone; light and dark mode; every interface style; English and Khmer.

**Out of scope:** the Vision Map, Timeline, Roadmap and record pages; the record window and forms (except setting the
first status, FR-145-07); Undated steps; obstacles, partners and other lists; the app header and sidebar; any server
change. The Tasks page does not change.

| WP | Work package |
|---|---|
| WP1 | Shared look, view switch and quick-add card |
| WP2 | Board columns |
| WP3 | Board cards |
| WP4 | List tables |
| WP5 | List density |

| ID | Deliverable |
|---|---|
| DL-145-1 | One shared "planning look" made from `TasksLook` and `tasks-page.css`, used by all five pages |
| DL-145-2 | The new Board and List look on the four pages |
| DL-145-3 | Tests, `DESIGN.md`, `CHANGELOG.md`, `USER_GUIDE.md`, `docs/UAT_V145.md`, `docs/km-review-v145.csv`, Khmer texts |

## 5. Assumptions, Constraints & Decisions

`CLAUDE.md` asks for the product owner's agreement before departing from `DESIGN.md`. The product owner
accepted **A** for all nine on 31 Dec 2026.

| ID | Question | A (accepted) | B |
|---|---|---|---|
| D-145-1 | Which page is "Vision"? | **Vision Areas** (`/vision-areas`). The Vision Map keeps its V122 to V128 design | Also restyle the Vision Map |
| D-145-2 | Colours and font | As D-144-2 and D-144-3: the Tasks colours and Inter in Modern with its default accent and background; a chosen accent, tone, font or High contrast is kept | Keep the app's colours and take only the layout |
| D-145-3 | Corners | As D-144-5: cards 12px, columns 14px in Modern | 12px for both |
| D-145-4 | Column colours | The colours of the existing status chips | New colours per page |
| D-145-5 | Quick-create **+** | Dreams, Goals and Steps, every column except Completed and Archived. None on Vision Areas, whose form has no status | Also add a status field to the vision area form |
| D-145-6 | Quick-add row on Vision Areas and Dreams | Not added: both need more than a title (a dream needs why, success and date), and Dreams has its guide | Add a title-only row |
| D-145-7 | Status on a card | A status menu drawn as on Tasks, with the same choices and questions | Keep the "Move to status" select |
| D-145-8 | Standard / Compact on the lists | Added to all four, remembered per page | App-wide setting only |
| D-145-9 | Release order | One page at a time: Goals, Steps, Dreams, Vision Areas | All four in one release |

**Assumptions:** no new library, endpoint or migration. **Constraint:** `StepsPage.tsx`, `GoalsPage.tsx` and
`DreamsPage.tsx` are each over 750 lines, so new cards go into their own files under `components/`.

## 6. Functional Requirements

### 6.1 WP1: shared look, view switch, quick add

| ID | Requirement | Priority |
|---|---|---|
| FR-145-01 | The four pages take the canvas, surface, text and font of the Tasks page, under the conditions of D-145-2. Opened only for their windows inside another page, they change nothing around it. | Must |
| FR-145-02 | The Board / List switch shows an icon and the word, with the chosen one raised. The choice is remembered as today. | Should |
| FR-145-03 | The quick-add rows of Goals and Steps take the one-card look. Fields, defaults and checks do not change. | Should |

### 6.2 WP2: board columns

| ID | Requirement | Priority |
|---|---|---|
| FR-145-04 | Each column head shows its status icon, name, count in a tinted badge and fold button, with the surface and edge of Tasks. No coloured side stripes. | Must |
| FR-145-05 | The count is the cards of that status that pass the search and filters. | Must |
| FR-145-06 | Folding, remembering folded columns and dropping a card on a folded column work as today. | Must |
| FR-145-07 | On Dreams, Goals and Steps, **+** opens the page's create form with that status chosen. All checks apply. A missing parent leads there first, as today. Cancel creates nothing. | Should |
| FR-145-08 | An empty column shows the dashed drop area; where the column has **+**, pressing it does the same. | Could |

### 6.3 WP3: board cards

Every card: code and priority with **⋮** on top; title (never cut); one line of context; date; progress bar with
percent; status menu and **View** button at the foot.

| ID | Requirement | Priority |
|---|---|---|
| FR-145-09 | **Vision Area:** context is the dream count; date is the next target; progress when it is known; unknown numbers stay "—". | Must |
| FR-145-10 | **Dream:** context is the vision area, type, rank and goal count; keeps the moonshot and overrun marks, the Current dream mark and notes. | Must |
| FR-145-11 | **Goal:** context is the dream and "{done} of {total} steps"; keeps the moonshot and overrun marks and notes. | Must |
| FR-145-12 | **Step:** context is the goal, sequence and task count; keeps Complex, "Break this into tasks" and notes. | Must |
| FR-145-13 | Priority and date are changed on the card where the list allows it today, with the same locks. | Should |
| FR-145-14 | Overdue and blocked are shown in words or an icon as well as colour. | Must |
| FR-145-15 | **View** and the title keep what each does today: View opens the record window, and a title that opens edit (V141) still does. | Should |
| FR-145-16 | Drag and drop, keyboard moves and each page's existing move rules work as today, including a dream's decision check and the closed Archived column. | Must |

### 6.4 WP4: list tables

| ID | Requirement | Priority |
|---|---|---|
| FR-145-17 | Rows have thin dividers and a hover tint. Every column of today stays, and the column chooser still works. | Must |
| FR-145-18 | On a computer and tablet the header stays visible while rows scroll, without breaking sideways scroll or row drag. | Should |
| FR-145-19 | When every row on the page has the same parent, the path shows once above the table: vision area (Dreams), area › dream (Goals), area › dream › goal (Steps). Otherwise each row shows its path. | Should |
| FR-145-20 | Each row has a **View** button beside the **⋮** menu. The menu keeps all its items. | Should |
| FR-145-21 | Progress is a slim bar with its percent. The explanation of a worked-out number (V115) stays where it is today. | Could |
| FR-145-22 | Sorting, reordering, selection, bulk changes with Undo, paging and the page in the address do not change. | Must |
| FR-145-23 | On a phone the existing cards of each page are kept, with the new colours, corners and type. | Must |

### 6.5 WP5: density

| ID | Requirement | Priority |
|---|---|---|
| FR-145-24 | **Standard / Compact** changes row height and padding only. The choice is kept on the device, per page. Until chosen it follows Appearance. | Could |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-145-01 | **No business logic change.** Nothing in `backend/`, `api/`, hooks that save or load, `utils/` rules, permissions or database changes. |
| NFR-145-02 | The same actions send the same requests with the same content. No new request is made to draw a view. |
| NFR-145-03 | Changes to shared parts (`StatusBoard`, `DataTable`, `ViewToggle`, `QuickAddRow`) are turned on by each page. All other boards and lists look as before, and so does Tasks. |
| NFR-145-04 | WCAG 2.2 AA in light, dark, every style and accent; never colour alone; visible focus; targets 44px where the pointer is a finger. |
| NFR-145-05 | Nothing below 12px (13px Khmer). No page scrolls sideways at 320px or 200% zoom; only boards and tables scroll inside their frames. |
| NFR-145-06 | No new library and no hard-coded colour or size in components. Page download limits hold. New-code coverage at least 80%. |

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-145-01 | With the same data, every count and filtered list on the four pages equals the one before the release | NFR-145-02, FR-145-05 |
| AC-145-02 | Beside Tasks, each of the four pages has the same column heads, card layout and table header | FR-145-01 to 04 |
| AC-145-03 | I press **+** on In progress on Goals: the form opens with that status; saved, the card is there | FR-145-07 |
| AC-145-04 | Vision Areas columns, and Completed columns, have no **+** | D-145-5 |
| AC-145-05 | I drag a High priority moonshot dream to Active: I am asked for the decision check as today | FR-145-16 |
| AC-145-06 | A complex step with no tasks still offers "Break this into tasks" on its card and row | FR-145-12 |
| AC-145-07 | With steps of one goal the path shows once; with two goals each row shows its path | FR-145-19 |
| AC-145-08 | I scroll 50 goals and still see the column names | FR-145-18 |
| AC-145-09 | I select rows on two pages, change the status, then Undo: all return | FR-145-22 |
| AC-145-10 | At 360px, in dark mode and in Khmer, all views are readable and usable | NFR-145-04, 05 |
| AC-145-11 | Tasks, Obstacles, Partners and the other boards look as before | NFR-145-03 |

## 9. Project Timeline and Deliverables

| Phase | Work | Check |
|---|---|---|
| 0 Decide (done) | Product owner accepts option A of D-145-1 to D-145-9 | Written in section 5 |
| 1 Shared look and Goals | DL-145-1, WP1 to WP5 on Goals | Component tests; Tasks tests pass unchanged |
| 2 Steps | The same on Steps | Component tests |
| 3 Dreams | The same on Dreams | Component tests, decision check |
| 4 Vision Areas and check | The same on Vision Areas; six widths, dark, styles, keyboard, Khmer | Browser tests, documents, UAT |

**Tests:** existing tests of behaviour keep their checks. Only how they find an element may change.

## 10. Risks and Mitigation Strategies

| Risk | Impact | Mitigation |
|---|---|---|
| Moving the Tasks styles to a shared file changes Tasks | A finished page looks different | Do the move first; AC-145-11 and the V144 tests |
| Four copies of the card drift apart | The pages stop matching again | One shared card frame; each page gives only its content |
| A new card drops a mark or link | A person loses information | Section 2.2; a test per mark |
| A fixed header breaks row drag or sideways scroll | Reorder stops working | Browser test of both together |
| Another agent is editing these pages | Merge conflicts | Page by page, merged small (`CLAUDE.md`) |

## 11. Project Team

| Role | Responsibility | Name |
|---|---|---|
| Product owner | Decisions, acceptance, sign-off | |
| Developer | Build and test | |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |
