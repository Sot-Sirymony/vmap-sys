# Business Requirements Document

> **Document note:** BRD **V141.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v140.md](BRD_VMS_v140.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request of 30 Dec 2026: "On the current Vision Areas page and Dreams page, clicking an
> item's title should open an edit modal instead of redirecting the user to the Vision Map Tree".
>
> **One difference from the request:** only a **dream's** title opens the Vision Map tree today. A **vision area's** name
> opens the Dreams page, filtered to that area. V141 changes both, because the request names both pages.
>
> **Changes to earlier rules:** the title part of FR-24.4 (the map is where a dream's title leads), and D-95-1, FR-95-03
> and FR-95-26 (an area's name opens its dreams).
>
> **Checked against:** the frontend code on `main` at `e99f117`, by reading it. The app was not run.
>
> **Replaced in part by** [BRD_VMS_v142.md](BRD_VMS_v142.md): a title opens the record window, not the edit form.
>
> **Document ID:** BRD_VMS_v141 · **Status:** decisions D-141-1 to D-141-4 answered by
> the product owner on 30 Dec 2026, all **A**; built; UAT to do · **Date:** 30 Dec 2026

---

## 1. Executive Summary

Pressing the title of a vision area or a dream in its list opens that item's edit window on the same page. The Vision Map
and the list of an area's dreams stay one press away, under controls that say where they lead.

- **Business Objective:** a person corrects an item from the list without losing their place.
- **Project Scope:** the titles on the Vision Areas page and the Dreams page: table, phone cards and board.
- **Key Stakeholders:** product owner, all users, developer.

## 2. Project Background

### 2.1 What a title does today

| Page | View | Pressing the title | File |
|---|---|---|---|
| Dreams | Table | Opens the Vision Map tree, `/dreams/{id}` | `DreamsPage.tsx:505` |
| Dreams | Phone | The same link | `DreamsPage.tsx:505` |
| Dreams | Board | Nothing; it is plain text | `DreamsPage.tsx:722` |
| Vision Areas | Table | Opens `/dreams?visionAreaId={id}` | `VisionAreaNameCell.tsx:27` |
| Vision Areas | Phone | The same address | `VisionAreasPage.tsx:442` |
| Vision Areas | Board | Nothing; it is plain text | `VisionAreaBoardCard.tsx:15` |

### 2.2 The problem

To edit, a person must open the ⋮ menu and choose **Edit**. Pressing the title, the largest target in the row, takes them
to another page instead.

### 2.3 What already exists

- Both pages have an edit window, opened by **Edit** in the ⋮ menu (`startEdit`). V141 opens the same window.
- The ⋮ menu has **View map** and **View goals** for a dream, and **View dreams** for an area.
- When these windows open over another page (V121), they show a link: **Open the map** or **View dreams**. On their own
  pages they do not.

## 3. Business Objectives

| ID | Objective | Measure | Today | Target |
|---|---|---|---|---|
| BO-141-1 | Editing from the list is direct | Presses from the list to the edit window | 2 | **1** |
| BO-141-2 | A person keeps their place | Titles on the two pages that leave the page on a normal press | 4 of 6 views | **0 of 6** |
| BO-141-3 | The map and the dreams stay easy to reach | Presses from the list to the map, or to an area's dreams | 1 | **2 at most** |

## 4. Project Scope & Deliverables

**In scope:** the title of a dream on the Dreams page and the name of an area on the Vision Areas page, in the table, on
the phone cards and on the board; a link in the two edit windows to the map or the dreams.

**Out of scope**

- Titles on other pages: Goals, Steps, Tasks, the Vision Map, the Dashboard, Today and search.
- The small area name under a dream's title, which still filters the Dreams page to that area.
- New fields, or a new layout for either window.
- The address `/dreams/{id}`, which still opens the Vision Map from bookmarks and links.

| ID | Deliverable |
|---|---|
| DL-141-1 | Titles that open the edit window, in all six views |
| DL-141-2 | The link in the two edit windows |
| DL-141-3 | Tests, `CHANGELOG.md`, `USER_GUIDE.md` ("The Vision Areas table"), `docs/UAT_V141.md` |

## 5. Assumptions, Constraints & Decisions

### 5.1 Assumptions

- On these two pages, people press a title to see or change the item more often than to go to the map. This was not
  measured.

### 5.2 Constraints

- The stack in `CLAUDE.md` stays. No new library, API change or database migration is needed.
- There is one edit window per kind. The title and **Edit** in the menu open the same one, with the same checks.

### 5.3 Decisions for the product owner

| ID | Question | Choices | Recommended | Answer |
|---|---|---|---|---|
| D-141-1 | Does the area's name change too, although it leads to the area's dreams and not to the tree? | **A.** Yes. **B.** No, only the dream's title | **A**: the request names both pages, and both lists then work alike | **A** (chosen by the product owner) |
| D-141-2 | Do titles on the board open the window too? | **A.** Yes. **B.** No, they stay plain text | **A**: a title does the same in every view | **A** (chosen by the product owner) |
| D-141-3 | What does the title of an **archived** item do? It cannot be edited until it is restored | **A.** Plain text, as an archived area is today. **B.** An archived dream's title still opens its map | **A**. The cost: an archived dream's map can no longer be opened from this page before it is restored | **A** (chosen by the product owner) |
| D-141-4 | What does Ctrl+click, Cmd+click or a middle click do? | **A.** Opens today's address in a new tab. **B.** Nothing special; the title becomes a button | **A**: links that open in place already work this way (V121, `PlaceLink`) | **A** (chosen by the product owner) |

## 6. Functional Requirements

Written for the chosen answer of each decision.

### 6.1 The title

| ID | Requirement | Priority |
|---|---|---|
| FR-141-01 | On the Dreams page, pressing a dream's title opens the **Edit Dream** window for that dream. The page does not change. | Must |
| FR-141-02 | On the Vision Areas page, pressing an area's name opens the **Edit Vision Area** window for that area. The page does not change. | Must |
| FR-141-03 | FR-141-01 and 02 hold in the table, on the phone cards and on the board. | Must |
| FR-141-04 | The window is the one that **Edit** in the ⋮ menu opens: the same values, checks, comments on a dream, and offer to restore unsaved text. | Must |
| FR-141-05 | The title of an archived item is plain text. Its menu keeps **Restore** and **Delete permanently**. | Must |
| FR-141-06 | Ctrl+click, Cmd+click and a middle click open a new tab: `/dreams/{id}` for a dream, `/dreams?visionAreaId={id}` for an area. | Should |
| FR-141-07 | On the board, dragging a card by its title still moves the card and does not open the window. | Must |
| FR-141-08 | Selecting, reordering, and changing priority, status or date in the row work as today and never open the window. | Must |

### 6.2 After the window

| ID | Requirement | Priority |
|---|---|---|
| FR-141-09 | After saving, the window closes and the row shows the new values. An item that no longer matches the filters leaves the list, as today. | Must |
| FR-141-10 | After saving or cancelling, the view, search, filters, sort, table page and scroll position are as before. | Must |
| FR-141-11 | After closing, the keyboard focus returns to the title that was pressed, if it is still in the list. | Must |

### 6.3 The way to the map and the dreams

| ID | Requirement | Priority |
|---|---|---|
| FR-141-12 | The Edit Dream window has the link **Open the map**; the Edit Vision Area window has **View dreams**. Both use the words and place they have when the window opens over another page. | Must |
| FR-141-13 | Following the link with unsaved text keeps that text, and the window offers it the next time that item is edited. | Must |
| FR-141-14 | **View map**, **View goals** and **View dreams** stay in the ⋮ menu. | Must |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-141-01 | WCAG 2.2 AA: a title is reached with Tab and opened with Enter, its name is the item's title, and assistive technology is told that it opens a dialog. |
| NFR-141-02 | On a phone the title's touch target is at least 44 px high, and the window fills the screen as today. |
| NFR-141-03 | The window opens from data already loaded; opening it does not wait for a request. |
| NFR-141-04 | The title keeps its look (`table-title-link`) in light and dark mode and every interface style (`DESIGN.md`). |
| NFR-141-05 | Existing words are reused: "Open the map" and "View dreams" already have Khmer. Any new text gets a Khmer draft. |
| NFR-141-06 | New-code coverage is at least 80%. Tests that expect the old behaviour are changed, not removed: `VisionAreasPage.test.tsx:57`, `VisionAreasPage.v95.test.tsx:100` and `:327`. |

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-141-01 | On Dreams, I press a title. The Edit Dream window opens with that dream's values, and I am still on Dreams | FR-141-01, 04 |
| AC-141-02 | On Vision Areas, I press a name. The Edit Vision Area window opens, and I am still on Vision Areas | FR-141-02, 04 |
| AC-141-03 | I do both again on a phone and on the board, with the same result | FR-141-03 |
| AC-141-04 | With a filter and a sort set, I open a dream, change its title and save. The new title shows, and the filter, sort and scroll position are unchanged | FR-141-09, 10 |
| AC-141-05 | Using only the keyboard, I open a window from a title and press Esc. The focus is on that title | FR-141-11, NFR-141-01 |
| AC-141-06 | From the edit window I reach the dream's map, or the area's dreams, with one press | FR-141-12 |
| AC-141-07 | I type in the window, follow the link, come back and edit the same item. My text is offered | FR-141-13 |
| AC-141-08 | I drag a board card by its title. It moves and no window opens | FR-141-07 |
| AC-141-09 | With **Show archived** on, an archived item's title cannot be pressed | FR-141-05 |
| AC-141-10 | I Ctrl+click a dream's title. Its map opens in a new tab | FR-141-06 |

## 9. Project Timeline and Deliverables

| Phase | Work | Depends on |
|---|---|---|
| 1 Decide (done, 30 Dec 2026) | D-141-1 to D-141-4 | Product owner |
| 2 Build (done, 30 Dec 2026) | Titles in the six views, the link in both windows, tests | Phase 1 |
| 3 Check | Browser checks on desktop and phone, UAT, documents | Phase 2 |

## 10. Risks and Mitigation Strategies

| Risk | Impact | Mitigation |
|---|---|---|
| People used the title to reach the map or an area's dreams | One more press, and surprise at first | The link in the window (FR-141-12), the ⋮ menu, a note in the changelog and User Guide |
| A press on a board title is taken for a drag, or the reverse | Windows open by accident | FR-141-07, checked with mouse and touch |
| Someone only wants to read, and changes something by mistake | A wrong value | Nothing in the form is saved before **Save changes**; comments on a dream still save by themselves (D-139-2) |
| Titles on Goals, Steps and Tasks open a record window, not this form | A small difference between lists | Accepted: dreams and areas have no such window |

## 11. Project Team

| Role | Responsibility | Name |
|---|---|---|
| Product owner | Decisions, acceptance, sign-off | |
| Developer | Build and test | |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |
