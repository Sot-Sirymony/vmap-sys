# Business Requirements Document

> **Document note:** BRD **V96.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V95.0.0. Everything in those documents stays in force unless a requirement below changes it. V96 makes the
> **title column wider** in the tables of dreams, goals and steps, so that a long title is easy to read in full. It does
> not remove a column, a feature or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write BRD V96 for the table view. Increase the width of the
> Title column so that long titles are easy to read in full. Apply this to the titles at every Page of Dream, Goal, and
> Step".
>
> **How the request was read:**
> - "The Title column" is the column headed **Dream**, **Goal** or **Step**.
> - "Every page of Dream, Goal, and Step" means the tables on **Dreams** (`/dreams`), **Goals** (`/goals`) and **Steps**
>   (`/steps`), and the table of dreams on the **Vision Map** (`/vision-map`, Table view). See D-96-4.
> - "Read in full" means that the whole title is on the screen: not cut, and without pointing at it or opening it.
>
> **Checked against** `main` at `06ca02c`, by reading the code and by **measuring the running app** in a browser with
> example titles (section 2). The proposed widths were tried on the same pages with temporary styles. Nothing was built before
> the decisions.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v96.0.0 · **Status:** Decisions D-96-1 to D-96-5 answered by the
> product owner (each with option A, 24 Dec 2026); built, UAT to do · **Date:** 24 Dec 2026

---

## 1. Executive Summary

No width is set for the title column, so the browser gives it only what the other columns leave. The more columns a table
has, the narrower the title. Goals has the most columns and the worst result: on a 1,280 px screen its title column is
**115 px** wide, and one long title takes **20 lines**.

V96 gives the title at least **320 px** and all the space that is left over. The room comes from smaller gaps between the
columns, the same gaps V95 uses on Vision Areas.

### Before and after

The same long title (207 characters) on a 1,280 px screen with the sidebar open:

| Table | Title width today | Lines today | Row height today | Title width after | Lines after | Row height after |
|---|---|---|---|---|---|---|
| Dreams | 213 px | 9 | 227 px | **375 px** | **4** | **126 px** |
| Goals | 115 px | 20 | 472 px | **320 px** | **5** | **146 px** |
| Steps | 166 px | 13 | 354 px | **320 px** | **5** | **170 px** |

### Three things to know before approving

| # | Finding | What V96 does |
|---|---|---|
| L-1 | **The tables do not get wider.** With the smaller gaps, Goals is 1,236 px (today 1,246), Steps 998 px (today 1,006) and Dreams still fits its 958 px frame | Wider titles without more sideways scrolling |
| L-2 | **Goals and Steps still scroll sideways at 1,280 px**, as today. On Goals, **Life area** moves partly out of view; Blockers, Progress and Action already are | Accepted, because the title matters most. Hiding columns is option C of D-96-2 |
| L-3 | **It is a small change.** Styles and one setting for each table | No server change, no migration, no new library, no new text on the screen |

**Recommendation:** approve option A for every decision.

## 2. Project Background

### What was measured

The example titles were a short one (23 characters), a medium one (81), a long one (207; the system allows 220) and a
Khmer one.

**Title column and lines, today**

| Table | Screen | Title width | Short | Medium | Long | Khmer |
|---|---|---|---|---|---|---|
| Dreams | 900 px | 173 px | 2 | 5 | 12 | 6 |
| Dreams | 1,280 px | 213 px | 1 | 3 | 9 | 5 |
| Dreams | 1,440 px | 354 px | 1 | 2 | 5 | 3 |
| Goals | 900 to 1,440 px | 115 px | 3 | 8 | 20 | 11 |
| Goals | 1,920 px | 446 px | 1 | 2 | 4 | 2 |
| Steps | 900 and 1,280 px | 166 px | 2 | 5 | 13 | 6 |
| Steps | 1,440 px | 262 px | 1 | 3 | 6 | 3 |

At 1,920 px the Dreams and Steps titles have more than 700 px and need no help. The problem is on laptops and tablets.

**With at least 320 px and the smaller gaps**

| Table | Screen | Title width | Short | Medium | Long | Khmer |
|---|---|---|---|---|---|---|
| Dreams | 1,280 px | 375 px | 1 | 2 | 4 | 2 |
| Dreams | 1,440 px | 515 px | 1 | 1 | 3 | 2 |
| Goals | 1,280 to 1,440 px | 320 px | 1 | 2 | 5 | 3 |
| Steps | 1,280 px | 320 px | 1 | 2 | 5 | 3 |
| Steps | 1,440 px | 424 px | 1 | 2 | 4 | 2 |
| Vision Map | 1,280 px | 320 px | 1 | 2 | 5 | 3 |
| Vision Map | 1,440 px | 362 px | 1 | 2 | 4 | 2 |

The Vision Map table was measured only together with a title that holds a long web address, which makes a column wider by
itself. Its normal width today is therefore not in this document.

### Strengths (keep)

- Titles in these tables are never cut on a computer; they wrap by word.
- The title opens the record, and the path to its parent stands below it.
- A table scrolls inside its own frame, so the page itself does not move sideways.
- Tasks already has a smallest title width (280 px), set for the same reason.

### Gaps (change)

| ID | Gap | Effect |
|---|---|---|
| G-96-1 | The title column has no smallest width | Long titles become tall, thin blocks; few rows fit on the screen |
| G-96-2 | Wide gaps between short columns such as Rank and Code take room from the title | Empty space next to a squeezed title |
| G-96-3 | On Dreams and Goals, chips ("Current dream", the Streamline result) stand beside the title | They take width from the title in the same row |
| G-96-4 | One long web address in a title stretches the column for every row. In the test Goals grew from 1,246 to 1,447 px | More sideways scrolling because of one record |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-96-1 | Read a title at a glance | At 1,280 px a title of up to 80 characters takes at most 2 lines, and the longest allowed title (220) at most 6 |
| BO-96-2 | See more records at once | Long titles no longer make a row taller than 200 px at 1,280 px |
| BO-96-3 | No new cost for the other columns | No table is wider than today at 1,280 px; every column is still there |
| BO-96-4 | The same everywhere | One rule for the title column in all tables in scope |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The title column of the tables on Dreams, Goals, Steps and the Vision Map (Table view), from 600 px upwards.
- The gaps between the columns of these four tables.
- The place of the chips beside the title.
- Tests, User Guide, UAT.

**Out of scope**

- The Board view, the Vision Map cards and tree, the timeline and the reports.
- Tasks, Vision Areas and other tables. Tasks already has its own smallest width.
- Which columns a table has, their order and their sorting.
- The parent path below the title.
- The longest title allowed (220 characters).

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-96-1 | One shared style for a wide title column, used by the four tables |
| DL-96-2 | The smaller gaps for the same tables, shared with the V95 rule for Vision Areas |
| DL-96-3 | Unit tests and `e2e/titleColumnV96.e2e.ts` |
| DL-96-4 | CHANGELOG and User Guide sections, `docs/UAT_V96.md` |

## 5. Assumptions & Constraints

### Assumptions

- Most people use a laptop between 1,280 and 1,440 px wide with the sidebar open.
- The title is the column people read first.

### Constraints

- The stack does not change. **No new library, no migration, no new endpoint.**
- `DataTable` is shared by many pages. A table outside the scope must look exactly as before.
- `DreamsPage.tsx`, `GoalsPage.tsx` and `StepsPage.tsx` are long already; the rule lives in shared code, not in each page.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-96-1 | How wide is the title column? | **A.** At least 320 px, and it takes all free space. **B.** At least 400 px, and it takes all free space. **C.** Each person drags the edge of the column. | **A**: a medium title already fits on 2 lines. **B** saves only one more line on the longest titles, and at 1,280 px it makes Dreams scroll sideways, which it does not do today. **C** is a larger change, and every person must first fix it themselves | **A** (recommended; chosen by the product owner) |
| D-96-2 | Where does the room come from? | **A.** Smaller gaps between columns, as on Vision Areas. **B.** Keep the gaps and let the table scroll further. **C.** Hide less used columns, such as Rank and Life area. | **A**: nothing is lost. With **B**, at 1,280 px Goals grows from 1,246 to 1,452 px and Dreams starts to scroll. **C** takes away facts that people use to sort | **A** (recommended; chosen by the product owner) |
| D-96-3 | What about very long titles? | **A.** Always the whole title, on as many lines as it needs. **B.** At most 3 lines, then "…" with the full text in a tooltip. | **A**: it is what the request asks for, "in full" | **A** (recommended; chosen by the product owner) |
| D-96-4 | Which tables? | **A.** Dreams, Goals, Steps and the dream table on the Vision Map. **B.** Only the pages Dreams, Goals and Steps. | **A**: the same dream should read equally well in both places | **A** (recommended; chosen by the product owner) |
| D-96-5 | And on a phone? There the table is a list of cards. Dreams shows the whole title; Goals and Steps cut it after 3 lines (V86, FR-86-01). | **A.** Leave the cards as they are. **B.** Show the whole title on the Goals and Steps cards too. | **A**: the request is about the table, the title already has the width of the card, and a tap opens the record | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

### 6.1 WP1 The title column

| ID | Requirement |
|---|---|
| FR-96-01 | In the four tables the title column is at least 320 px wide at every screen width from 600 px upwards (D-96-1). |
| FR-96-02 | The title column takes the space the other columns do not need. The other columns do not grow. |
| FR-96-03 | The whole title is shown. It is not cut, and no "…" is added (D-96-3). |
| FR-96-04 | A title breaks between words. Only a word or web address longer than the column is broken inside, so that one title cannot stretch the table (G-96-4). |
| FR-96-05 | Khmer titles follow the same rules and never overlap the line above or below. |

### 6.2 WP2 Room for the title

| ID | Requirement |
|---|---|
| FR-96-06 | The space on the left and right of each cell becomes 5 px, as on Vision Areas (D-96-2). |
| FR-96-07 | The space above and below a cell does not change. |
| FR-96-08 | Dates, status and priority stay on one line, as today. |
| FR-96-09 | Vision Areas and these four tables use the same style rule, not a copy of it. |

### 6.3 WP3 Beside and below the title

| ID | Requirement |
|---|---|
| FR-96-10 | The small signs before a title (dream picture, moonshot, schedule warning) stay in front of its first line. |
| FR-96-11 | A chip ("Current dream", the Streamline result, "Add a backup path", "On the backup path") goes to a line of its own when it does not fit beside the title. It never makes the title narrower. |
| FR-96-12 | The parent path, the hints and the "Complex step" box on Steps stay below the title and use the wider column. |

### 6.4 WP4 What stays the same

| ID | Requirement |
|---|---|
| FR-96-13 | Opening a record from its title, sorting, dragging rows, selecting rows, bulk actions, paging and the row menu work as before. |
| FR-96-14 | When the table is wider than its frame, it scrolls sideways inside the frame, with the mouse, a finger and the keyboard, as today. |
| FR-96-15 | Below 600 px the cards do not change (D-96-5). |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-96-01 | At 1,280 px with the sidebar open, no table in scope is wider than before V96, measured with the same example records. |
| NFR-96-02 | The page itself never scrolls sideways, at any width from 360 px. |
| NFR-96-03 | WCAG 2.2 AA: the text can be enlarged to 200% without losing a title; press targets do not get smaller. |
| NFR-96-04 | Light and dark mode and all three interface styles follow DESIGN.md. No new colour and no new text size. |
| NFR-96-05 | Tables outside the scope do not change. |
| NFR-96-06 | No extra request to the server, and no width worked out by script while the page is used. |

### Business rules

| ID | Rule |
|---|---|
| BR-96-1 | In a table of dreams, goals or steps, a title is always shown in full on a computer. |
| BR-96-2 | A change that adds a column to one of these tables keeps the title at 320 px or more. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server | None |
| Browser | A shared style for the title column and the cell gaps |

### Example: Goals at 1,280 px

Today:

| Code | Goal | Target |
|---|---|---|
| G-003 | Build a <br> repeatable <br> literature <br> review <br> workflow <br> … 8 lines | 14 days overdue |

After V96:

| Code | Goal | Target |
|---|---|---|
| G-003 | Build a repeatable literature review workflow for <br> public health research projects | 14 days overdue |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-96-01 | On a 1,280 px screen, a goal title of 80 characters takes at most 2 lines on Goals. The same is true on Dreams and Steps. |
| AC-96-02 | A title of 220 characters is fully readable in each of the four tables, without a tooltip and without opening the record. |
| AC-96-03 | On Dreams at 1,280 px every column is in view without scrolling sideways, as today. |
| AC-96-04 | On Goals and Steps at 1,280 px I can still scroll to every column, and the table is not wider than before. |
| AC-96-05 | On a 1,920 px screen the title has at least as much room as before. |
| AC-96-06 | A title with a long web address wraps inside its column and does not stretch the table. |
| AC-96-07 | A long Khmer title is fully readable. |
| AC-96-08 | A goal with a Streamline chip, and the current dream with its chip, still give the title the full width of the column. |
| AC-96-09 | I can open, sort, drag, select, archive and restore records as before. |
| AC-96-10 | On a phone, and in the Board view, everything looks as before. |
| AC-96-11 | Tasks, Partners, Obstacles and the other tables look as before. |
| AC-96-12 | The dream table on the Vision Map follows the same rules. |

## 9. Project Timeline and Deliverables

### Project Timeline

The change is small, so it is built in one pull request to `main` after the decisions.

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-96-1 to D-96-5 | Answers recorded here |
| 2 Build | FR-96-01 to FR-96-15 | Wider titles in the four tables |
| 3 Finish | Browser tests, documents, UAT script | AC-96-01 to AC-96-12 checked |

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `styles/global.css` (the shared rule; the V95 `.area-table` gap rule joins it); a class on the table card and on the title column in `DreamsPage.tsx`, `GoalsPage.tsx`, `StepsPage.tsx` and `DreamDetailPage.tsx` |
| 3 | `e2e/titleColumnV96.e2e.ts`, `docs/CHANGELOG.md`, `docs/USER_GUIDE.md`, `docs/UAT_V96.md`, `DESIGN.md` (the rule for title columns) |

### Tests to add

- Unit: each of the four tables marks its title column; the title text is complete; chips stay outside the title.
- Browser, at 900, 1,280, 1,440 and 1,920 px with the example titles: title width, number of lines, table width against
  the numbers in section 2, no sideways scrolling of the page, no cut text.
- Browser: a long web address, a Khmer title, a moonshot, a schedule warning and each chip.
- Browser: Tasks and Partners keep their widths; the phone cards at 360 px do not change.
- No Khmer drafts are needed, because no text on the screen is new.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Columns look too close together | The same gaps are already in use on Vision Areas; check all three interface styles with the product owner |
| On Goals a person must scroll a little sooner to see Life area | The table is not wider than today; hiding columns can follow later (section 11) |
| A shared style changes other tables by mistake | The rule needs a class that only the tables in scope have; a browser test measures two other tables |
| Many long titles still make tall rows | At most 5 or 6 lines instead of 20; option B of D-96-3 can be added later |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-96-1 to D-96-5; accepts the result |
| UAT testers | One person with long titles in their own plan, on a laptop; one with Khmer titles |
| Developer (Claude Code) | Builds phases 2 and 3, tests and documentation |

### Other candidates considered for V96

| Candidate | Why not now |
|---|---|
| A **Columns** button to choose the columns, as on Helpers and Obstacles | Useful for Goals, but it is a separate choice for each person; the next step if Goals still feels wide |
| Keep the title in place while the table scrolls sideways | Helps on Goals, but takes a third of the frame on a small laptop |
| The same width for Tasks | Tasks has 280 px already; one small change if wished |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-96-1 to D-96-5: option A | 24 Dec 2026 |
