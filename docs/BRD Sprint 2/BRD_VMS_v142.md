# Business Requirements Document

> **Document note:** BRD **V142.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v141.md](BRD_VMS_v141.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's correction of 30 Dec 2026, after V141: the title on the Goals page shows the right window;
> the Vision Areas page and the Dreams page must open the same kind of window.
>
> **Changes to earlier rules:** V141 opened the plain edit form. FR-141-01, 02, 04, 05 and 12, and D-141-3, are replaced
> below. FR-141-03, 06 to 08, 10, 11 and 14 stay.
>
> **Document ID:** BRD_VMS_v142 · **Status:** built; UAT to do · **Date:** 30 Dec 2026

---

## 1. Executive Summary

Pressing the title of a dream or a vision area opens the **record window** that a goal has (BRD 135). A person can then read
the item, see what is under it, change it and go to what belongs to it, without leaving the list.

- **Business Objective:** a title does the same on Vision Areas, Dreams, Goals, Steps and Tasks.
- **Project Scope:** a record window for a dream and for a vision area, and the titles on their two pages.
- **Key Stakeholders:** product owner, all users, developer.

## 2. Project Background

On Goals, Steps and Tasks a title opens the record window. On Dreams and Vision Areas V141 opened the edit form instead,
because those two kinds had no record window. BRD 141 accepted that difference as a risk; the product owner did not.

## 3. Business Objectives

| ID | Objective | Measure | V141 | Target |
|---|---|---|---|---|
| BO-142-1 | One kind of window for the whole plan | Plan lists whose titles open the record window | 3 of 5 | **5 of 5** |

## 4. Project Scope & Deliverables

**In scope:** the two windows; titles in the table, on phone cards and on the board; links to a dream or an area inside other
record windows.

**Out of scope:** comments on a vision area (the server keeps comments for dreams, goals and steps only); the edit form
behind **Edit** in the ⋮ menu, which stays as it is on Goals; the form that opens from the Vision Map.

| ID | Deliverable |
|---|---|
| DL-142-1 | The window of a dream and of a vision area |
| DL-142-2 | Tests, `CHANGELOG.md`, `USER_GUIDE.md`, `docs/UAT_V142.md`, `docs/km-review-v142.csv` |

## 5. Assumptions, Constraints & Decisions

No new library, API or database change. Decisions made from "the same as Goals"; the product owner can change them:

| ID | Decision |
|---|---|
| D-142-1 | An **archived** title opens its window too, to read only, with **Restore**, as on Goals. This replaces D-141-3 |
| D-142-2 | The status is saved at once, with **Undo**; every other field waits for **Save changes**, as on Goals |
| D-142-3 | Ctrl+click still opens the map, or the area's dreams, in a new tab (D-141-4) |

## 6. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-142-01 | Pressing a title on Dreams or Vision Areas, in the table, on a phone card or on the board, opens the record window of that item. The page stays. | Must |
| FR-142-02 | The window has the four areas of BRD 135: top bar (path, copy link, expand, more, close), main column, side column of folding cards, and the foot with **Cancel** and **Save changes**. | Must |
| FR-142-03 | **Previous** and **Next** go through the dreams of the same area, or through the areas, in the order of the list. | Must |
| FR-142-04 | Unsaved changes are asked about before they are lost, are kept in the tab when the person goes on to another record, and can be undone after saving (FR-135-10 to FR-135-14). | Must |
| FR-142-05 | A dream shows and changes: title, status, description, why it matters, success, area, priority, type, dates, progress, rank, scheduling, moonshot and picture. It lists its goals, obstacles, partners, messages and comments, and adds a goal, partner or message. | Must |
| FR-142-06 | A high-priority moonshot dream that is set to Active shows the eight questions of FR-55.1 in the window. The status is then saved with **Save changes**. | Must |
| FR-142-07 | A vision area shows and changes: name, status, description, vision statement, priority and rank. It shows the number of goals, the progress and the next target, lists its dreams, and adds a dream. | Must |
| FR-142-08 | **Open the map** (dream) and **View dreams** (area) are in the window. | Must |
| FR-142-09 | A dream or area named inside a record window opens in that window, and **Back** returns. | Must |
| FR-142-10 | The open item is in the address (`/dreams?open=5`, `/vision-areas?open=5`), so it can be shared and survives a reload. `/dreams/5` stays the map. | Must |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-142-01 | WCAG 2.2 AA in light and dark mode, and on a phone; the focus returns to the title after closing. |
| NFR-142-02 | The look is that of the record window in `DESIGN.md`; no new colours or sizes. |
| NFR-142-03 | New-code coverage is at least 80%. New texts have a Khmer draft. |

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-142-01 | A title on Dreams, and a name on Vision Areas, open a window with the same layout as a goal's | FR-142-01, 02 |
| AC-142-02 | From an area I open one of its dreams, then **Back** shows the area | FR-142-09 |
| AC-142-03 | I change several fields, press **Save changes**, and the list shows them; **Undo** puts them back | FR-142-04 |
| AC-142-04 | I reload the page with a window open, and it is still open | FR-142-10 |
| AC-142-05 | The same works on a phone and on the board, and dragging a card by its title still moves it | FR-142-01 |
| AC-142-06 | An archived title opens to read, with **Restore** | D-142-1 |

## 9. Project Timeline and Deliverables

| Phase | Work |
|---|---|
| 1 Build (done, 30 Dec 2026) | The two windows, titles, tests, documents |
| 2 Check | UAT by the product owner |

## 10. Risks and Mitigation Strategies

| Risk | Impact | Mitigation |
|---|---|---|
| Two ways to edit: the window, and the form behind **Edit** | A person may wonder which to use | The same as on Goals; both save the same fields with the same server checks |

## 11. Project Team

| Role | Responsibility | Name |
|---|---|---|
| Product owner | Decisions, acceptance, sign-off | |
| Developer | Build and test | |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |
