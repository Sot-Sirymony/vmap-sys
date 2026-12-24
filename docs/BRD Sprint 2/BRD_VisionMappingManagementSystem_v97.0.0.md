# Business Requirements Document

> **Document note:** BRD **V97.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V96.0.0. Everything in those documents stays in force unless a requirement below changes it. V97 makes the
> **Title column wider** in the table on the **Obstacles** page, so that a long title is easy to read in full. It does
> not remove a column, a feature or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write BRD V97 for the table view. Increase the width of the
> Title column so that long titles are easy to read in full. Apply this to the titles at to Page obstacles".
>
> **How the request was read:**
> - "Page obstacles" is the page **Obstacles** (`/obstacles`), and "the table view" is its **List** view.
> - "Read in full" means the same as in V96: the whole title is on the screen, not cut, and without pointing at it or
>   opening it.
> - V96 left Obstacles unchanged on purpose (AC-96-11). V97 replaces that one point for Obstacles.
>
> **Checked against** `main` at `48e778c`, by reading the code and by **measuring the running app** in a browser with
> example obstacles (section 2). The proposed widths were tried on the same page with temporary styles. What was
> measured after building is in [CHANGELOG](../CHANGELOG.md), 97.0.0.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v97.0.0 · **Status:** Built on option A of D-97-1 to D-97-4 (section 5.3);
> UAT to do ·
> **Date:** 24 Dec 2026

---

## 1. Executive Summary

No width is set for the Title column on Obstacles, so the browser gives it only what the other columns leave. On a
1,280 px screen that is **104 px**, less than any table had before V96, and one long title takes **23 lines**.

V97 gives the title at least **320 px**, as V96 did for dreams, goals and steps. The room comes from smaller gaps between
the columns and from an **Action** column that uses two lines.

### Before and after

A 1,280 px screen with the sidebar open and the six standard columns:

| Title | Lines today | Row height today | Lines after | Row height after |
|---|---|---|---|---|
| Short (22 characters) | 3 | 126 px | **1** | 126 px |
| Medium (80) | 8 | 187 px | **2** | 177 px |
| Long (218; the system allows 220) | 23 | 492 px | **5** | **177 px** |
| Khmer (110) | 11 | 248 px | **2** | **126 px** |

### Three things to know before approving

| # | Finding | What V97 does |
|---|---|---|
| L-1 | **The V96 rule cannot be copied as it is.** There the title takes all free space. Obstacles has two more columns with sentences, **Where** and **Next action**. With the V96 rule they stay about 100 px wide even on a large screen, and rows at 1,920 px grow from 118 to 177 px | The title has the same smallest width, but shares the free space with these two columns (D-97-3) |
| L-2 | **The Action column is the widest today** (243 px), because its button and two icons stand on one line | The button stands on the first line and the icons below it: 141 px (D-97-2) |
| L-3 | **At 1,280 px the table still scrolls sideways a little:** it is 987 px wide in a frame of 958 px. Today it is 980 px | Accepted, because the title gets three times the width for 7 px. Option B of D-97-1 has no scrolling |

**Recommendation:** approve option A for every decision.

## 2. Project Background

### What was measured

Four open obstacles on one step ("Choose the methods and draft the methodology section"). Two of them have a helper,
"Dr Sok Dara", and a next action. "Today" is `main`; "after" is option A of every decision.

**Title column and lines, with the six standard columns**

| Screen | | Title width | Short | Medium | Long | Khmer | Tallest row | Table / frame |
|---|---|---|---|---|---|---|---|---|
| 640 px | Today | 104 px | 3 | 8 | 23 | 11 | 492 px | 980 / 542 px |
| | After | **320 px** | 1 | 2 | 5 | 2 | 177 px | 987 / 542 px |
| 900 px | Today | 104 px | 3 | 8 | 23 | 11 | 492 px | 980 / 746 px |
| | After | **320 px** | 1 | 2 | 5 | 2 | 177 px | 987 / 746 px |
| 1,280 px | Today | 104 px | 3 | 8 | 23 | 11 | 492 px | 980 / 958 px |
| | After | **320 px** | 1 | 2 | 5 | 2 | 177 px | 987 / 958 px |
| 1,440 px | Today | 189 px | 1 | 4 | 10 | 5 | 228 px | fits |
| | After | **395 px** | 1 | 2 | 4 | 2 | 136 px | fits |
| 1,920 px | Today | 524 px | 1 | 2 | 3 | 2 | 118 px | fits |
| | After | **709 px** | 1 | 1 | 3 | 1 | 99 px | fits |

**With the four extra columns of the Columns button switched on** (Severity, Rank, Who could help, Solution)

| Screen | | Title width | Long title | Tallest row | Table / frame |
|---|---|---|---|---|---|
| 1,280 px | Today | 104 px | 23 lines | 492 px | 1,408 / 958 px |
| | After | **320 px** | 5 lines | 177 px | 1,342 / 958 px |
| 1,920 px | Today | 205 px | 9 lines | 208 px | fits |
| | After | **448 px** | 4 lines | 136 px | fits |

**The other columns at 1,280 px**

| | Checkbox | Title | Kind | Where | Helpers | Next action | Status | Action |
|---|---|---|---|---|---|---|---|---|
| Today | 70 | 104 | 100 | 111 | 97 | 123 | 133 | 243 |
| After | 52 | **320** | 82 | 93 | 79 | 105 | 115 | 141 |

Each column is 18 px narrower only because its gaps are smaller; its text has the same room. Only Action changes its
layout.

### Strengths (keep)

- Titles in this table are never cut; they wrap by word.
- The title opens the obstacle in the drawer.
- Each open obstacle shows one next step in words, such as "Ask Dr Sok Dara" (V80).
- **Columns** lets each person choose the extra columns.
- The table scrolls inside its own frame, so the page itself does not move sideways.

### Gaps (change)

| ID | Gap | Effect |
|---|---|---|
| G-97-1 | The Title column has no smallest width | Long titles become tall, thin blocks; at 1,280 px one obstacle can fill half the screen |
| G-97-2 | The button and icons in Action stand on one line | The least read column takes a quarter of the table |
| G-97-3 | Wide gaps between short columns such as Kind and Helpers | Empty space next to a squeezed title |
| G-97-4 | One long web address in a title stretches the column for every row. In the test the table grew from 980 to 1,192 px | More sideways scrolling because of one record |
| G-97-5 | A helper's name is part of the Action button, and the button never breaks (found in the code, not measured) | A long name makes the Action column wider still |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-97-1 | Read what is in the way at a glance | At 1,280 px a title of up to 80 characters takes at most 2 lines, and the longest allowed title (220) at most 6 |
| BO-97-2 | See more obstacles at once | At 1,280 px a long title no longer makes a row taller than 200 px |
| BO-97-3 | Almost no cost for the other columns | At 1,280 px the table is at most 10 px wider than today; every column is still there |
| BO-97-4 | One rule for titles | The same smallest width and the same gaps as the V96 tables, from the same style |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The Title column of the table on Obstacles (List view), from 600 px upwards.
- The gaps between its columns, and the layout inside its Action column.
- Tests, User Guide, UAT.

**Out of scope**

- The Board view, the phone cards, the drawer and the forms of Obstacles.
- Obstacles shown on other pages, such as the Dashboard and the reviews.
- Other tables, such as Helpers, Partners, Communication and Tasks.
- Which columns the table has, their order, their sorting and the **Columns** button.
- The four tables of V96, which stay exactly as they are.
- The longest title allowed (220 characters).

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-97-1 | The V96 title style, extended with a version that shares the free space, used by Obstacles |
| DL-97-2 | An Action column in two lines |
| DL-97-3 | Unit tests and `e2e/obstacleTitleV97.e2e.ts` |
| DL-97-4 | CHANGELOG and User Guide sections, a DESIGN.md line, `docs/UAT_V97.md` |

## 5. Assumptions & Constraints

### Assumptions

- Most people use a laptop between 1,280 and 1,440 px wide with the sidebar open.
- The title is the column people read first; Where and Next action come next.

### Constraints

- The stack does not change. **No new library, no migration, no new endpoint, no new text on the screen.**
- `DataTable` and the V96 styles are shared. A table outside the scope must look exactly as before.
- `ObstaclesPage.tsx` is long already; the rule lives in shared code and in `obstacleTable.tsx`.
- The Board view uses the same action buttons. The two-line layout applies in the table only.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

The four questions were not answered one by one. On 24 Dec 2026 the user asked to implement all phases of this BRD
without waiting for approval, so the recommended option A was built for each. Any of them can still be changed.

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-97-1 | How wide is the Title column? | **A.** At least 320 px, as in V96. **B.** At least 280 px. **C.** At least 400 px. | **A**: the same as the other tables. **B** fits a 1,280 px screen without scrolling sideways, but the longest titles take 6 lines and long Khmer titles 3. **C** saves one line on the longest titles, and at 1,280 px the table is about 110 px wider than its frame | **A** built, as the recommended option, under the go-ahead of 24 Dec 2026 to implement all phases |
| D-97-2 | Where does the room come from? | **A.** Smaller gaps, and the Action column in two lines: the button first, the icons below. **B.** Smaller gaps only. **C.** Move **Where** to the Columns button, so that it is hidden until a person chooses it. | **A**: nothing is lost and rows do not get taller. With **B**, at 1,280 px the table is 1,071 px wide, and about half of the Action column is out of view. **C** hides which step is blocked | **A** built, as the recommended option, under the go-ahead of 24 Dec 2026 to implement all phases |
| D-97-3 | Who gets the free space on a larger screen? | **A.** Title, Where and Next action share it. **B.** The title takes all of it, as in V96. | **A**: at 1,920 px the title still has 709 px and rows are at most 99 px high. With **B** the title is wider, but Where and Next action stay narrow and rows reach 177 px | **A** built, as the recommended option, under the go-ahead of 24 Dec 2026 to implement all phases |
| D-97-4 | And on a phone? There each obstacle is a card, and a title is cut after 3 lines (V86). | **A.** Leave the cards as they are. **B.** Show the whole title on the card. | **A**: the request is about the table, and a tap opens the obstacle. It is also the answer given for V96 (D-96-5) | **A** built, as the recommended option, under the go-ahead of 24 Dec 2026 to implement all phases |

## 6. Functional Requirements

The requirements are written for option A of every decision.

### 6.1 WP1 The Title column

| ID | Requirement |
|---|---|
| FR-97-01 | In the Obstacles table the Title column is at least 320 px wide at every screen width from 600 px upwards, whichever extra columns are shown (D-97-1). |
| FR-97-02 | The whole title is shown. It is not cut, and no "…" is added. |
| FR-97-03 | A title breaks between words. Only a word or web address longer than the column is broken inside, so that one title cannot stretch the table (G-97-4). |
| FR-97-04 | Khmer titles follow the same rules and never overlap the line above or below. |
| FR-97-05 | Free space is shared between Title and the other columns with sentences: Where, Next action and, when shown, Who could help and Solution. Title gets the largest share when it holds long titles (D-97-3). |

### 6.2 WP2 Room for the title

| ID | Requirement |
|---|---|
| FR-97-06 | The space on the left and right of each cell becomes 5 px, from the same style rule as Vision Areas and the V96 tables, not a copy of it. |
| FR-97-07 | The space above and below a cell does not change. |
| FR-97-08 | In the Action column the next step ("Find help", "Ask …", "Follow up …", "Close" or "Waiting on …") stands on the first line. The help icon and the row menu stand together on the line below, and are never separated (D-97-2). |
| FR-97-09 | An obstacle without a next step, such as a resolved or archived one, shows its icons on the first line, without an empty line above them. |
| FR-97-10 | The Action column is at most 160 px wide. A longer helper name continues on the next line inside the button and is not cut (G-97-5). |
| FR-97-11 | Status stays on one line, as today. |

### 6.3 WP3 What stays the same

| ID | Requirement |
|---|---|
| FR-97-12 | Opening an obstacle from its title, sorting, selecting rows, bulk actions, paging, filters, the Columns button, every action button and the row menu work as before. |
| FR-97-13 | When the table is wider than its frame, it scrolls sideways inside the frame, with the mouse, a finger and the keyboard, as today. |
| FR-97-14 | The Board view, and the cards below 600 px, do not change (D-97-4). |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-97-01 | At 1,280 px with the sidebar open, the table is at most 990 px wide with the six standard columns, and not wider than today with all ten, measured with the example obstacles of section 2. |
| NFR-97-02 | The page itself never scrolls sideways, at any width from 360 px. |
| NFR-97-03 | WCAG 2.2 AA: the text can be enlarged to 200% without losing a title; press targets do not get smaller; the keyboard reaches the title, the next step, the help icon and the menu in the same order as today. |
| NFR-97-04 | Light and dark mode and all three interface styles follow DESIGN.md. No new colour and no new text size. |
| NFR-97-05 | Tables outside the scope, the four V96 tables included, do not change. |
| NFR-97-06 | No extra request to the server, and no width worked out by script while the page is used. |

### Business rules

| ID | Rule |
|---|---|
| BR-97-1 | In the Obstacles table a title is always shown in full on a computer. |
| BR-97-2 | A change that adds a column to this table keeps the title at 320 px or more. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server | None |
| Browser | The shared title style, and the layout of the Action column |

### Example: Obstacles at 1,280 px

Today:

| Title | Kind | Action |
|---|---|---|
| My mentor <br> has no time <br> before the <br> end of the <br> quarter to <br> review the <br> draft <br> proposal | Time | [Ask Dr Sok Dara] (?) ⋮ |

After V97:

| Title | Kind | Action |
|---|---|---|
| My mentor has no time before the end of the <br> quarter to review the draft proposal | Time | [Ask Dr Sok Dara] <br> (?) ⋮ |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-97-01 | On a 1,280 px screen, an obstacle title of 80 characters takes at most 2 lines. |
| AC-97-02 | A title of 220 characters is fully readable in the table, without a tooltip and without opening the obstacle. |
| AC-97-03 | At 1,280 px I can scroll to every column, and only a small part of Action is out of view, as today. |
| AC-97-04 | With all extra columns switched on, the title is still at least 320 px wide. |
| AC-97-05 | On a 1,920 px screen the title has at least as much room as before, and rows are not taller than before. |
| AC-97-06 | A title with a long web address wraps inside its column and does not stretch the table. |
| AC-97-07 | A long Khmer title is fully readable. |
| AC-97-08 | The next step stands above the help icon and the row menu, and each of them works as before. |
| AC-97-09 | A resolved obstacle has no empty line in its Action column. |
| AC-97-10 | A helper with a long name does not make the Action column wider than 160 px, and I can read the whole name. |
| AC-97-11 | I can open, sort, select, archive and restore obstacles as before. |
| AC-97-12 | On a phone, and in the Board view, Obstacles looks as before. |
| AC-97-13 | Dreams, Goals, Steps, the Vision Map, Helpers, Partners and Tasks look as before. |

## 9. Project Timeline and Deliverables

### Project Timeline

The change is small, so it is built in one pull request to `main` after the decisions.

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-97-1 to D-97-4 | Answers recorded here |
| 2 Build | FR-97-01 to FR-97-14 | Wider titles on Obstacles |
| 3 Finish | Browser tests, documents, UAT script | AC-97-01 to AC-97-13 checked |

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `styles/global.css` (the V96 `.wide-title-table` rule, with a version that shares the free space; the two-line Action cell); `components/obstacles/obstacleTable.tsx` (the class of the Title column); `ObstaclesPage.tsx` (the class on the table card; one wrapper around the two icons, in the table only) |
| 3 | `e2e/obstacleTitleV97.e2e.ts`, `docs/CHANGELOG.md`, `docs/USER_GUIDE.md`, `docs/UAT_V97.md`, `DESIGN.md` |

### Tests to add

- Unit: the Title column is marked once and its text is complete; the help icon and the menu share one wrapper; a
  resolved obstacle has no empty line; the Board view has no wrapper.
- Browser, at 640, 900, 1,280, 1,440 and 1,920 px with the example obstacles: title width, number of lines, row height,
  table width against section 2, no sideways scrolling of the page, no cut text. At 1,280 and 1,920 px also with all
  extra columns.
- Browser: a long web address, a Khmer title, a long helper name and each kind of next step.
- Browser: `titleColumnV96.e2e.ts` still passes; Helpers and Partners keep their widths; the phone cards at 360 px do not
  change.
- No Khmer drafts are needed, because no text on the screen is new.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| People look for the icons where they were | They stay in the same column and in the same order, directly below the button |
| Short rows get taller because Action has two lines | In the test no row at 1,280 px is taller than today. At 1,920 px a row with a short title grows from 85 to 91 px |
| Khmer button texts may be longer than 160 px | They wrap inside the button; checked in the browser with the Khmer interface |
| A change to the shared V96 style changes Dreams, Goals or Steps by mistake | Obstacles gets its own extra class; the V96 browser test runs again |
| Many steps with long names still make tall rows through **Where** | It shares the free space (D-97-3); shortening the step name can follow later |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-97-1 to D-97-4; accepts the result |
| UAT testers | One person with long obstacle titles and helpers in their own plan, on a laptop; one with Khmer titles |
| Developer (Claude Code) | Builds phases 2 and 3, tests and documentation |

### Other candidates considered for V97

| Candidate | Why not now |
|---|---|
| The same wide title on Helpers, Partners and Communication | Not requested; each has other columns and needs its own measuring |
| Keep the title in place while the table scrolls sideways | Only a small part of the table is out of view at 1,280 px |
| Show Where below the title, as the parent path on Goals | It would free a column, but Where could then no longer be sorted; a good next step if the table still feels wide |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-97-1 to D-97-4: option A built under the go-ahead of 24 Dec 2026 to implement all phases; not answered one by one | |
