# Business Requirements Document

> **Document note:** BRD **V95.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V94.0.0. Everything in those documents stays in force unless a requirement below changes it. V95 brings the
> **Vision Areas table** (`/vision-areas`) up to the level of the **Dreams table** (`/dreams`), and shows for each area
> what is happening in the dreams and goals under it. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write BRD 95 for improvement the vision page relate table
> please get get sample from dream page".
>
> **How the request was read:**
> - "The vision page" means the **Vision Areas** page, not the Vision Map.
> - "Relate table" means the table on that page, together with facts from the records related to each area: its dreams
>   and goals.
> - "Get sample from dream page" means that the Dreams page is the model for layout and behaviour.
> - If the wish was to list each area's dreams **inside** the Vision Areas page, that is option B of D-95-1.
>
> **Checked against** `main` at `f55a5dc` by reading the code. One fault (G-95-3) was also **reproduced** with a
> temporary test, which was then deleted. Files read:
> - `pages/VisionAreasPage.tsx` (498 lines) and its test, `pages/DreamsPage.tsx` (943 lines), `pages/GoalsPage.tsx`
>   (phone card), `pages/DreamDetailPage.tsx` (dream progress)
> - `components/common/`: `DataTable`, `SummaryStrip`, `PhoneCard`, `Breadcrumbs`, `RowActionsMenu`; `hooks/useUrlFilter.ts`
> - `VisionAreaController`, `VisionAreaService`, `VisionArea`, `VisionAreaResponse`, `DashboardService` (area progress)
>
> **Document ID:** BRD_VisionMappingManagementSystem_v95.0.0 · **Status:** Decisions D-95-1 to D-95-6 answered by
> the product owner (each with the recommended option); nothing is built · **Date:** 24 Dec 2026

---

## 1. Executive Summary

Vision Areas is the top of the plan, but its table says little: a name, a priority, a status and one number. The Dreams
table does more. Its titles open the record, chips above it show what is late, dates are visible, and a filtered list
has its own address that can be saved as a bookmark.

After V95, a person can answer three questions from the Vision Areas table without opening anything else:

| Question | Where the answer is |
|---|---|
| Which areas have no dream yet? | **Dreams** column, and a chip "2 without dreams" |
| Which areas are moving? | **Progress** column |
| Where is something late or due soon? | **Next target** column, and a chip "1 with overdue dreams" |

### Before and after

| | Today | After V95 |
|---|---|---|
| Columns | Order, Code, Name, Priority, Rank, Status, Dreams | Order, Code, **Vision area**, Priority, Rank, Status, **Dreams and goals**, **Progress**, **Next target** |
| The name | Plain text | A link to the dreams of the area, with its vision statement below |
| Above the table | Filters only | Summary chips that filter, then filters |
| Filters | Lost on reload | Kept in the address, as on Dreams |
| On a phone | A long list of labels and values | The short card used for goals, steps and tasks |

### Three things to know before approving

| # | Finding | What V95 does |
|---|---|---|
| L-1 | **No server change is needed.** The page can work out the numbers from the dream and goal lists, which other pages already load | Frontend only; no migration, no new library |
| L-2 | **The Dreams number can be wrong today.** After an area is archived or restored, the count is not loaded again | Numbers reload after every change |
| L-3 | **"Archived" in the Status field does not really archive.** It only changes the word: dreams stay active, the area stays in the list, and there is no Restore. The area also disappears from the choices on the Dreams page | Only the **Archive** action archives (D-95-5) |

**Recommendation:** approve option A for every decision, and build V94 first, because both change `VisionAreasPage.tsx`.

## 2. Project Background

### Vision Areas compared with Dreams

| Feature | Dreams (the model) | Vision Areas today | V95 |
|---|---|---|---|
| Title opens the record's landing place | Yes, the dream's map | No link | Add |
| Second line under the title | Parent area | Nothing | Add: the vision statement |
| Number of children | Goals | Dreams | Keep, add goals |
| Date with overdue in red | **Target** | None | Add: **Next target** |
| Progress | Not in the table (on the Vision Map cards) | None | Add |
| Summary chips | Total, overdue, active, completed | None | Add |
| Filters in the address | Yes | No | Add |
| "Overdue only" filter | Yes | No | Add |
| Search | Code, title, description, why, success | Code, name, description | Add the vision statement |
| Drag to reorder, bulk actions, board, columns that sort | Yes | Yes | Keep |
| "Archived" in the form's Status field | No | Yes, without archiving (L-3) | Take out |
| Short phone card | No | No | Add, from Goals |

### Strengths (keep)

- The colour dot of each area, used in the same colour elsewhere.
- Archiving shows first how many dreams, goals, steps and tasks go with it.
- Row menu: View dreams, Add dream, Plan a dream in this area.
- The guided wizard for the first area, and the AI suggestions.

### Gaps (change)

| ID | Gap | Effect |
|---|---|---|
| G-95-1 | The name is not a link | The most natural click does nothing; "View dreams" is hidden in a menu |
| G-95-2 | No progress, date or overdue sign | The table does not show where attention is needed |
| G-95-3 | Dream counts load once, when the page opens. Reproduced: after an archive the areas were loaded again, the dreams were not | Wrong numbers until the page is opened again |
| G-95-4 | While counts load, or if they fail to load, the table shows **0** | "0 dreams" looks like a fact |
| G-95-5 | Filters are kept only in memory | Lost on reload; no link from the Dashboard to a filtered list |
| G-95-6 | The Status field and the board offer "Archived" without archiving (L-3) | An area that is half archived |
| G-95-7 | "Edit Vision Area", "Description" and "dream(s)" are not translated | English text in the Khmer interface |
| G-95-8 | On a phone every column becomes a label and value | Few areas fit on the screen |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-95-1 | See the state of every area at once | The three questions in section 1 are answered without leaving the page |
| BO-95-2 | Go to the dreams faster | One click on the name instead of two in the menu |
| BO-95-3 | Numbers can be trusted | Counts and progress are right after every change, and progress equals the Dashboard's |
| BO-95-4 | One way of working | What a person learned on Dreams works the same on Vision Areas |
| BO-95-5 | Good on a phone | At 360 × 800 px at least 3 areas are fully visible after scrolling to the list |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The table, summary chips, filters, phone card and board card of the Vision Areas page.
- Numbers from related dreams and goals.
- The "Archived" status fault (L-3) on this page.
- Tests, Khmer, User Guide, UAT.

**Out of scope**

- The Dreams page. It is the model and does not change.
- The create and edit form, except the Status choices and missing translations.
- Errors inside dialogs (V94).
- A separate page for one vision area (D-95-1, option C).
- Any change to progress rules, priorities, archiving or restoring.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-95-1 | `utils/areaSummary.ts`: the numbers of each area, worked out from dreams and goals |
| DL-95-2 | `components/vision-areas/`: `VisionAreaNameCell.tsx`, `VisionAreaPhoneCard.tsx`, `areaColumns.tsx` |
| DL-95-3 | `VisionAreasPage.tsx`: new columns, chips, filters in the address, reload after every change |
| DL-95-4 | `api/visionAreaApi.ts`: status change through the existing `PATCH` |
| DL-95-5 | Tests and `e2e/visionAreasV95.e2e.ts` |
| DL-95-6 | CHANGELOG and User Guide sections, `docs/km-review-v95.csv`, `docs/UAT_V95.md` |

## 5. Assumptions & Constraints

### Assumptions

- Most people have between 3 and 15 vision areas.
- The dream and goal lists return only live records unless archived ones are asked for, as today.

### Constraints

- The stack does not change. **No new library, no migration, no new endpoint.**
- `DataTable`, `SummaryStrip` and `PhoneCard` are shared by many pages. V95 uses them as they are.
- `VisionAreasPage.tsx` stays under 800 lines, so new parts go into their own files.
- New-code coverage at least 80%.
- Shared files: `km.ts` gets one `// V95 ...` block at the end; each document gets its own section.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-95-1 | How does a person see the dreams of an area? | **A.** The name opens the Dreams page, filtered to that area. **B.** An arrow on each row opens a small list of its dreams inside the table. **C.** A new page for each area. | **A**: that page exists, with every filter and action. **B** repeats it in a small space and needs a change to the shared table | **A** (recommended; chosen by the product owner) |
| D-95-2 | How is an area's progress worked out? | **A.** The average of its goals, as on the Dashboard. **B.** The average of its dreams. | **A**: the same area must not show two different numbers | **A** (recommended; chosen by the product owner) |
| D-95-3 | Where do goals go? | **A.** As small text under the dream count. **B.** A column of their own. | **A**: keeps the table to ten columns, so it fits a 1,280 px screen better | **A** (recommended; chosen by the product owner) |
| D-95-4 | What is shown under the name? | **A.** The vision statement, one line, cut with "…". **B.** Nothing. | **A**: it reminds the person why the area matters, and it is shown nowhere in the list today | **A** (recommended; chosen by the product owner) |
| D-95-5 | "Archived" as a status? | **A.** Take it out of the form and stop the board from setting it; archive only with the Archive action. **B.** Leave it. | **A**: **B** keeps half-archived areas | **A** (recommended; chosen by the product owner) |
| D-95-6 | Order with V94? | **A.** V94 first. **B.** V95 first. | **A**: V94 changes the shared form this page uses | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

### 6.1 WP1 The table

| ID | Column | Requirement |
|---|---|---|
| FR-95-01 | **Order** | As today, with drag to reorder. |
| FR-95-02 | **Code** | As today, in the small label style of the Dreams table. |
| FR-95-03 | **Vision area** | The colour dot and the name. The name is a link (`table-title-link`, as on Dreams) to `/dreams?visionAreaId={id}`. For an archived area it is plain text. |
| FR-95-04 | | Under the name: the vision statement on one line, cut with "…"; the full text in a tooltip that also opens with the keyboard. Nothing when it is empty (D-95-4). |
| FR-95-05 | **Priority**, **Rank**, **Status** | As today. |
| FR-95-06 | **Dreams** | The number of live dreams; under it, small: "{count} goals". With no dreams: "0" and a link **Add dream**, which opens the existing create flow for that area. |
| FR-95-07 | **Progress** | The shared progress bar with the percent. With no goals: "—", not 0%. |
| FR-95-08 | **Next target** | The earliest target date of the area's open dreams, shown with `RelativeDate`, so a late date is red and says how late. "—" when no open dream has a date. |
| FR-95-09 | **Action** | The row menu, with the same entries as today. |
| FR-95-10 | All | Every column except Action sorts. "—" always sorts last. |

### 6.2 WP2 How the numbers are worked out

| ID | Requirement |
|---|---|
| FR-95-11 | Live dreams are dreams that are not archived. Open dreams are live dreams that are not Completed. |
| FR-95-12 | Progress is the average of the live goals of the area, rounded as on the Dashboard (D-95-2). |
| FR-95-13 | An area has overdue dreams when at least one open dream has a target date before today. |
| FR-95-14 | The numbers load again after every create, edit, archive, restore, delete and bulk action on the page, and after the AI assistant adds areas (G-95-3). |
| FR-95-15 | While the numbers load, a short grey placeholder is shown. If they cannot load, the cells show "—" and one line above the table says "Dream and goal numbers could not be loaded." with **Retry**. The areas stay usable (G-95-4). |
| FR-95-16 | Archived areas show "—" for dreams, progress and next target, because their dreams are archived with them. |

### 6.3 WP3 Summary chips and filters

| ID | Requirement |
|---|---|
| FR-95-17 | The shared `SummaryStrip` stands above the filters: "{count} vision areas", "{count} with overdue dreams" (red), "{count} without dreams" (amber), "{count} active", "{count} completed" (green). |
| FR-95-18 | A press on a chip filters the table; a second press removes the filter. As on Dreams, chips with 0 are hidden. |
| FR-95-19 | The chips count areas that are not archived, whether or not archived areas are shown. |
| FR-95-20 | Two new checkboxes in the filter panel: **With overdue dreams** and **Without dreams**. They are the same filters as the chips. |
| FR-95-21 | Priority, rank, status and the two new filters are kept in the address with `useUrlFilter`: `priority`, `letterRank`, `status`, `overdue`, `empty`. Search stays out of the address, as on Dreams. |
| FR-95-22 | "Without dreams" never matches while the numbers are missing (FR-95-15). |
| FR-95-23 | Search also looks in the vision statement. |
| FR-95-24 | When nothing matches: "No vision areas match these filters.", as today, with a button **Clear filters**. |

### 6.4 WP4 Phone and board

| ID | Requirement |
|---|---|
| FR-95-25 | Below 600 px the table uses the shared `PhoneCard`: the colour dot and name, the menu, the status and progress, then one small line: "3 dreams · Target in 12 days". High and Critical priority are shown, others are not. |
| FR-95-26 | A tap on the name opens the area's dreams. The menu has Move up and Move down, as on the Goals cards. |
| FR-95-27 | The board card shows the dot, name, code, priority, number of dreams, progress and next target. A card with overdue dreams gets the `list-card--overdue` look used on the Dreams board. |

### 6.5 WP5 The "Archived" status

| ID | Requirement |
|---|---|
| FR-95-28 | The Status field of the form offers Active, Paused and Completed. The Dreams form already leaves "Archived" out. |
| FR-95-29 | On the board, the Archived column appears only while **Show archived** is on. A card cannot be moved into or out of it; Archive and Restore in the menu do that. |
| FR-95-30 | An area that already has the status Archived without being archived stays in the list. Its form shows "Archived" as the current value, with the hint "This area is not fully archived. Choose another status, or use Archive in the row menu." |
| FR-95-31 | A move on the board uses the existing `PATCH /vision-areas/{id}/status`, not a full update, so it cannot overwrite text changed in another tab. |

### 6.6 WP6 Words

| ID | Requirement |
|---|---|
| FR-95-32 | All texts on the page go through the translation, including "Edit Vision Area", "Create Vision Area", "Description" and the board card. |
| FR-95-33 | One and many are written correctly: "1 dream", "3 dreams", not "dream(s)". |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-95-01 | The areas appear without waiting for the numbers. |
| NFR-95-02 | At most two more list requests than areas alone: dreams (as today) and goals. Both use the existing 30-second cache. |
| NFR-95-03 | With 50 areas, 500 dreams and 3,000 goals, filtering and sorting answer within 100 ms. The numbers are worked out in one pass, not per row. |
| NFR-95-04 | WCAG 2.2 AA: links have names that make sense alone; red and amber always come with words; everything works with the keyboard. |
| NFR-95-05 | At 1,280 px with the sidebar open the page itself does not scroll sideways; at 360 px nothing does. |
| NFR-95-06 | Light and dark mode and all three interface styles follow DESIGN.md. No new colour. |
| NFR-95-07 | Every new text has a Khmer draft in `docs/km-review-v95.csv`. |
| NFR-95-08 | Only the signed-in person's own data is used (rules 13 and 14). |

### Business rules

| ID | Rule |
|---|---|
| BR-95-1 | An area's progress is the same on the Vision Areas page and the Dashboard. |
| BR-95-2 | A number that is not known is shown as "—", never as 0. |
| BR-95-3 | An area is archived only by the Archive action, which archives everything under it. |
| BR-95-4 | Completed dreams are never overdue. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server | None. `PATCH /vision-areas/{id}/status` exists and is not used by this page today |
| Browser | `areaSummary(dreams, goals)` gives, for each area: `dreams`, `goals`, `progress`, `nextTarget`, `overdueDreams` |

### Example

| Order | Code | Vision area | Priority | Rank | Status | Dreams | Progress | Next target |
|---|---|---|---|---|---|---|---|---|
| 1 | VA-001 | **Career** <br> I do work that helps people | High | A | Active | 3 <br> 8 goals | 45% | 5 days overdue |
| 2 | VA-002 | **Health** <br> I have energy every day | High | A | Active | 1 <br> 2 goals | 70% | in 3 weeks |
| 3 | VA-003 | **Family** | Medium | B | Active | 0 <br> Add dream | — | — |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-95-01 | I press the name "Career". The Dreams page opens and shows only the Career dreams. Back returns me to Vision Areas with my filters. |
| AC-95-02 | An area with three live dreams and eight live goals shows "3" and "8 goals". |
| AC-95-03 | The progress of each area is the same as on the Dashboard. |
| AC-95-04 | One dream in Career is late. Career shows the late date in red with words, and the chip says "1 with overdue dreams". |
| AC-95-05 | I complete that dream and come back. The chip and the red date are gone. |
| AC-95-06 | I press the chip "without dreams". Only empty areas are shown, and each offers **Add dream**. |
| AC-95-07 | I filter by High priority and reload. The filter is still on. The copied address shows the same list in another tab. |
| AC-95-08 | I archive an area, show archived areas and restore it. The numbers are right each time without a reload. |
| AC-95-09 | The goals cannot be loaded. I still see and edit my areas; the numbers are "—" and **Retry** brings them back. |
| AC-95-10 | The edit form has no "Archived" choice, and a card cannot be moved to Archived on the board. |
| AC-95-11 | An area with the old half-archived status can be set to Active or archived properly. |
| AC-95-12 | On a phone at 360 px I see short cards, open an area's dreams with one tap, and can move a card up and down. |
| AC-95-13 | Reorder by dragging, bulk archive, restore and delete, the board, the wizard and the AI assistant work as before. |
| AC-95-14 | The whole page is in Khmer when Khmer is chosen. |
| AC-95-15 | The Dreams page looks and works exactly as before. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase ends in its own pull request to `main` and waits for the product owner (CLAUDE.md).

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-95-1 to D-95-6 | Answers recorded here |
| 2 Numbers and columns | FR-95-01 to FR-95-16 | The new table |
| 3 Chips and filters | FR-95-17 to FR-95-24 | Find areas that need attention |
| 4 Phone, board, status | FR-95-25 to FR-95-31 | The same quality on a phone; no half-archived areas |
| 5 Finish | FR-95-32, FR-95-33, browser tests, Khmer drafts, documents, UAT script | AC-95-01 to AC-95-15 checked |

### Where the work goes

| Phase | Files |
|---|---|
| 2 | New `utils/areaSummary.ts`, `components/vision-areas/areaColumns.tsx`, `VisionAreaNameCell.tsx`; `pages/VisionAreasPage.tsx` |
| 3 | `pages/VisionAreasPage.tsx` |
| 4 | New `VisionAreaPhoneCard.tsx`; `api/visionAreaApi.ts`; `StatusBoard.tsx` only if it cannot yet close a column to moves |
| 5 | `i18n/km.ts`, `docs/*`, `e2e/visionAreasV95.e2e.ts` |

### Tests to add

- `areaSummary`: no dreams, no goals, archived and completed dreams, a date today, earliest date, rounding as on the
  Dashboard.
- Page: link on the name, both lines of the Dreams cell, "—" and Retry, chips on and off, filters from and to the
  address, reload of numbers after archive, restore, delete and bulk actions.
- Status: no "Archived" in the form, no board move into it, the half-archived hint, `PATCH` used for a move.
- Two current tests change on purpose: the check of the name cell, and the board move that expects `updateVisionArea`.
- Browser: Playwright for AC-95-01, -04, -07, -08 and -12 at 1,280 px and 360 px, with an accessibility check.
- Rebuild the API contract snapshot, because one API function is added (CLAUDE.md rule 7).

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| The table becomes too wide | Goals under dreams (D-95-3); one line for the statement; check at 1,280 px with the sidebar open |
| V94 and V95 change the same page | V94 first (D-95-6); merge `origin/main` before starting |
| Progress differs from the Dashboard | The same rule and rounding, with a test using the same example data |
| Very large plans load slowly | Areas show first; one pass over the lists. If it is still slow, a server summary can be a later change |
| People used the "Archived" status on purpose | The hint in FR-95-30, a User Guide note; no data is changed without them |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-95-1 to D-95-6; accepts each phase |
| Khmer reviewer | Reviews `docs/km-review-v95.csv` |
| UAT testers | One new and one experienced participant, on a computer and a phone |
| Developer (Claude Code) | Builds phases 2 to 5, tests and documentation |

### Open questions

1. Should the Dashboard's "Vision Area progress" rows link to this page or to the area's dreams? (Proposed: leave as it
   is in V95.)

### Other candidates considered for V95

| Candidate | Why not now |
|---|---|
| Counts of steps and tasks | Two more large lists to load; the Vision Map shows them |
| Progress from the server for each area | Only needed for very large plans |
| Change status and priority inside the table | Dreams does not have it; a change for all tables together |
| Fix "Archived" on the Dreams board | The Dreams form does not offer it, but its board does. It needs its own check of the dream rules; suggested as the next small BRD |
| The new phone card on Dreams | Useful, but Dreams is the model here and stays unchanged |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-95-1 to D-95-6 | |
