# Business Requirements Document

> **Document note:** BRD **V98.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V97.0.0. Everything in those documents stays in force unless a requirement below changes it. V98 makes the
> **list pages** faster and safer to use: the list starts higher, a search is still there when you come back, a
> half-typed form is not lost, and Search finds every record. It does not remove a feature, a field or any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "please advise write next BRD 98 for recommend improve UX/UI
> on current system".
>
> **How the request was read:** the product owner asks for advice, so this document recommends what to improve next, and
> in which order. Section 11 lists what was considered and left out.
>
> **Checked against** `main` at `48e778c`, by **using the running app** in a browser with an example plan (1 dream,
> 4 goals, 10 steps, 29 tasks, 4 obstacles, 3 partners, 2 resources) and by reading the code. 31 pages were opened
> at 1,280 × 800 px and at 390 × 844 px. Nothing is built yet.
>
> **V97** (wider titles on Obstacles) is still a draft. V98 does not depend on it, and the two can be built in any order.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v98.0.0 · **Status:** Decisions D-98-1 to D-98-6 answered by the
> product owner (each with option A, 24 Dec 2026); not built, waiting for the product owner's go-ahead ·
> **Date:** 24 Dec 2026

---

## 1. Executive Summary

Recent versions improved single pages: the Dashboard, the Tree, the Tasks board and the tables. What is left is mostly
**the same few problems on many pages**. Four of them cost time or lose work every day:

| # | Problem found | Where | What V98 does |
|---|---|---|---|
| P-1 | **The list starts low.** On Tasks the first task is 881 px down, below the bottom of an 800 px screen | Tasks, Goals, Steps, Dreams, Vision Areas, Requests | Search in view, other filters behind **Filters**, as on Obstacles since V78 |
| P-2 | **A search is lost.** Search, open another page, press Back: the search is empty | All 7 lists tested | The search and filters are still there |
| P-3 | **Typed text is lost.** Press Esc or Cancel in a half-typed form: it closes without a word, and the text is gone | Dreams, Goals, Steps, Tasks, Partners, Requests | The text is kept and offered when the form opens again |
| P-4 | **Search (Ctrl K) finds only pages and dreams.** "librarian", a word in 3 steps and 9 tasks, gives "No matches" | Every page | Goals, steps, tasks, obstacles, people, resources and messages are found too |

Two smaller groups follow: phone versions of three pages that V86 did not reach (P-5), and names and small mistakes that
make the app look unfinished (P-6).

### Before and after

The first row of the list, on a 1,280 × 800 px screen:

| Page | Today | After | How the "after" is known |
|---|---|---|---|
| Tasks | 881 px (no task in view) | **at most 500 px** | Target; needs FR-98-04 as well |
| Requests | 723 px | **at most 500 px** | Target; needs FR-98-05 as well |
| Goals | 633 px | **473 px** | Tried with temporary styles |
| Steps | 611 px | **473 px** | Tried with temporary styles |
| Dreams | 550 px | **412 px** | Tried with temporary styles |
| Vision Areas | 550 px | **412 px** | Tried with temporary styles |

**The product owner chose option A for every decision on 24 Dec 2026.** Phase 2 is recommended as the first to build. It has the largest effect for the
least work.

## 2. Project Background

### What was found

**P-1 The list starts low**

- Tasks, Goals, Steps, Dreams, Vision Areas and Requests show every filter all the time on a computer. Tasks has 7 fields,
  2 dates and 3 tick boxes, on three lines.
- Obstacles, Helpers and Partners already use the compact form (search, then a **Filters** button). The shared
  `FilterPanel` supports it; six pages do not use it.
- On Goals, Steps and Dreams the Board/List switch takes a line of its own.
- On Tasks a "Today's top 3" card, the counts and a quick add on two lines come before the list as well.

**P-2 A search is lost**

| Page | Search typed | After opening Today and pressing Back |
|---|---|---|
| Goals, Steps, Tasks, Obstacles, Dreams, Partners, Helpers | a word from a title | empty, on all seven |

Opening a record in the drawer and closing it keeps the search (checked on Steps). Only leaving the page loses it. The
search and filters are not part of the page address, so they also cannot be bookmarked.

**P-3 Typed text is lost**

A title was typed in the "create" form, the form was closed, and it was opened again:

| Form | After Cancel or Esc |
|---|---|
| Dream, Goal, Step, Task, Partner, Message | **Text gone; no question, no offer** |
| Vision area, Obstacle | Text still there |

Dream, Obstacle and Message do keep a draft for a page reload (V71), but closing the form deletes it. In V94 the product
owner chose to close at once (D-94-5, option A), on the ground that these forms "already keep a draft", and left the other
forms to a later BRD. The test shows that the draft does not help when the form is closed.

**P-4 Search finds only pages and dreams**

| Typed in Search (Ctrl K) | In the plan | Result |
|---|---|---|
| public health researcher | a dream | found |
| literature | a goal | No matches |
| librarian | steps and tasks | No matches |
| budget | an obstacle | No matches |
| Chan Sophea | a partner | No matches |

**P-5 Phone pages that V86 did not reach** (390 px; the bar at the bottom covers the last part of the screen)

| Page | First row today | Also |
|---|---|---|
| Requests | 797 px, behind the bottom bar | Large empty space around "Which message should I send first?" |
| Who can help, People | 681 px | A card inside a card inside a card; menu buttons of 26 px |
| Who can help, Resources | 643 px | The same |
| Timeline | – | Four filters so narrow that they read "A…"; three full-width buttons above the tabs |

For comparison, Goals and Steps start at 379 px and Tasks at 437 px since V86.

**P-6 Names and small mistakes**

| ID | Found | Effect |
|---|---|---|
| S-1 | The menu says **Requests**, the page says **Communication**; the menu says **Tasks**, the page says **Tasks Board**, also in List view | People wonder whether they are in the right place |
| S-2 | On a phone the top bar of **Who can help, Resources** says **Dashboard** | Wrong place name |
| S-3 | A brand-new account sees "The sidebar has a new order" | It never saw the old order |
| S-4 | "BOARD", "LIST", "PEOPLE" and other tabs and switches are in capitals | DESIGN.md asks for sentence case; still open in `TODOS.md` (R2-004) |
| S-5 | On Tasks, 26 small links and buttons are smaller than 24 px on a computer; on Steps 24 | Easy to miss with the mouse |

### Strengths (keep)

- One solid button for the main action on the list pages.
- Every page tested has a page heading. Sideways scrolling, dark mode and accessibility are already checked by browser
  tests.
- Archiving a single record normally offers Undo.
- The compact toolbar, the draft bar and the phone card exist already. V98 mostly uses them in more places.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-98-1 | See the work, not the controls | At 1,280 × 800 px the first row starts at most 500 px down on every list page |
| BO-98-2 | Never repeat a search | After Back, the search, filters, sorting and page of all lists are as they were |
| BO-98-3 | Never lose typed text | No create or edit form loses text by Esc, Cancel, a click outside or a reload |
| BO-98-4 | Find anything in one place | A word from any title in the plan finds its record with Ctrl K |
| BO-98-5 | The same way of working everywhere | One toolbar, one memory and one draft rule, shared by all list pages |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The list pages: Tasks, Goals, Steps, Dreams, Vision Areas, Obstacles, Who can help (People and Resources), Requests.
- Their create and edit forms.
- Search (Ctrl K and the Search button).
- On a phone: Who can help, Requests and Timeline.
- The mistakes S-1 to S-5.

**Out of scope**

- The columns of the tables and their widths (V95 to V97).
- The Dashboard, Today, the Tree and Build my plan.
- The rules of the method, and which fields a form has.
- Search inside journals, the Daily Log, logs and assessments. They are private reflections.
- New colours, fonts or interface styles.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-98-1 | The compact toolbar on six more pages |
| DL-98-2 | A shared memory for list search and filters |
| DL-98-3 | Drafts for all forms in scope, with one rule |
| DL-98-4 | One search endpoint and a wider Search window |
| DL-98-5 | Phone layouts for Who can help, Requests and Timeline; S-1 to S-5 corrected |
| DL-98-6 | Tests, CHANGELOG, User Guide, API document, Khmer drafts (`docs/km-review-v98.csv`), `docs/UAT_V98.md` |

## 5. Assumptions & Constraints

### Assumptions

- Most work is done on a laptop, with short checks on a phone (DESIGN.md).
- Most people search or use one or two filters; few use all of them each time. This was not measured. It is the main
  thing to check in the usability test (FR-98-31).

### Constraints

- The stack does not change. **No new library and no migration.** One new read-only endpoint (D-98-4).
- `TasksBoardPage.tsx` has 1,282 lines, and Goals, Steps and Dreams more than 900 each. The new behaviour lives in shared
  code, and these pages should become shorter, not longer.
- Existing links such as `/tasks?stepId=…`, `?create=goal` and `?open=…` keep working.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-98-1 | How much of this to build? | **A.** All, in four phases, each with its own pull request. **B.** Phases 2 and 3 only (P-1 to P-3). **C.** Phase 2 only (P-1 and P-2). | **A**: each phase is useful alone, so work can stop after any of them | **A** (recommended; chosen by the product owner) |
| D-98-2 | Where do the filters go on a computer? | **A.** Behind a **Filters** button with a count; the search stays in view; filters in use show as chips. **B.** They stay open, as today. | **A**: it is how Obstacles and Who can help already work, and it saves 83 to 160 px. The cost is one more click to reach a filter | **A** (recommended; chosen by the product owner) |
| D-98-3 | How long is a search remembered? | **A.** In the page address: Back, reload and bookmarks bring it back; the menu link opens the full list. **B.** Until the tab is closed, also from the menu. | **A**: nobody is surprised by an old filter that hides records. With **B** a list can look too short days later | **A** (recommended; chosen by the product owner) |
| D-98-4 | How does Search find records? | **A.** The server searches all kinds with one request. **B.** The browser loads all lists when Search opens. | **A**: fast with a large plan. **B** needs no server change but loads up to seven lists | **A** (recommended; chosen by the product owner) |
| D-98-5 | What happens when a half-typed form is closed? | **A.** It closes at once, the text is kept, and the form offers it next time. **B.** It asks "Discard what you typed?" first. | **A**: no extra question, and nothing is lost. This extends D-94-5 to every form | **A** (recommended; chosen by the product owner) |
| D-98-6 | Which names? | **A.** Page titles follow the menu: **Requests** and **Tasks**. **B.** The menu follows the page titles. | **A**: the menu was named by the product owner in V77, and both words are shorter | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision.

### 6.1 WP1 The list starts higher

| ID | Requirement |
|---|---|
| FR-98-01 | Tasks, Goals, Steps, Dreams, Vision Areas and Requests use the compact toolbar: search, **Filters** with the number in use, then the Board/List switch, on one line at 1,280 px. |
| FR-98-02 | Each filter in use shows as a chip below the toolbar, such as "Status: In progress", with a button to remove it. **Clear all** removes them together. No line shows when no filter is in use. |
| FR-98-03 | The toolbar has the same order on every list page. All filters of today are still there. |
| FR-98-04 | On Tasks, "Today's top 3" becomes one line, the counts stand beside the page text, and the quick add fits on one line at 1,280 px. |
| FR-98-05 | On Requests, "Get help" and "Follow-ups due" move into the heading, as on Obstacles, and the empty space around "Which message should I send first?" goes. |
| FR-98-06 | "Drag a row to move it to a new position." shares a line with other text or sits below the table. It does not push the list down. |

### 6.2 WP2 Lists remember

| ID | Requirement |
|---|---|
| FR-98-07 | Search, filters, sorting and page number of each list in scope are part of the page address. |
| FR-98-08 | Back, Forward and reload bring back exactly that list. The scroll position returns too when the record is still there. |
| FR-98-09 | A menu link opens the full list, without filters (D-98-3). |
| FR-98-10 | Typing in the search does not add a step to the browser history for each letter. |
| FR-98-11 | An address with an unknown or old filter value opens the list without that filter and without an error. |
| FR-98-12 | Links from the Dashboard and the count chips use the same addresses, so that they open the same list. |

### 6.3 WP3 Typed text is safe

| ID | Requirement |
|---|---|
| FR-98-13 | The create and edit forms of vision areas, dreams, goals, steps, tasks, obstacles, partners, resources and messages keep unsaved text when they are closed by Esc, Cancel, the X or a click outside, and after a reload. |
| FR-98-14 | When such a form opens again, the existing bar offers **Restore what you typed** and **Discard**. The form itself starts empty, or with the saved record. |
| FR-98-15 | A draft belongs to one form and one record: text typed for goal A is never offered on goal B. |
| FR-98-16 | A draft goes when the form is saved, when it is discarded, when the person signs out and when the tab is closed. |
| FR-98-17 | Nothing is offered when nothing was typed. Values the form fills in by itself do not count. |
| FR-98-18 | Passwords, codes and settings are never kept as drafts. |

### 6.4 WP4 Search finds everything

| ID | Requirement |
|---|---|
| FR-98-19 | Search finds pages, actions, vision areas, dreams, goals, steps, tasks, obstacles, partners, resources and messages, by a part of the title or name, or by the code, such as T-014. |
| FR-98-20 | Results are grouped by kind, at most 5 for each, with **Show all** to open that list with the same search. |
| FR-98-21 | Each result shows where it belongs, such as the goal of a step, so that two records with the same title can be told apart. |
| FR-98-22 | Choosing a result opens the record. |
| FR-98-23 | Pages and actions show at once. Records follow when 2 or more letters are typed, with "Searching…" while the answer is on its way. |
| FR-98-24 | When the search fails, the window says so and offers **Try again**; pages and actions still work. |
| FR-98-25 | Archived records are not shown. |

### 6.5 WP5 Phone pages

| ID | Requirement |
|---|---|
| FR-98-26 | On Who can help and Requests the main button is the **+** beside the title, as on Tasks since V86, and "Get help" and "Follow-ups due" share one line. |
| FR-98-27 | People, resources and messages use the phone card of V86, one card deep. |
| FR-98-28 | On Timeline the filters sit behind **Filters**, and "Management report" and "Back to the Vision Map" go, because the tabs below them lead to the same pages. |
| FR-98-29 | Buttons and links on these pages are at least 44 px high on a phone, except links inside a sentence. |

### 6.6 WP6 Names, small mistakes and a test with people

| ID | Requirement |
|---|---|
| FR-98-30 | S-1 to S-5 are corrected: page titles follow the menu (D-98-6); the top bar names the open page on every page; the sidebar notice shows only to accounts made before V77; tabs and switches use sentence case; links and buttons in tables have a press area of at least 24 × 24 px. |
| FR-98-31 | Five people try the list pages before phase 2 and after phase 4: find a task, filter a list and come back to it, close a form by mistake and go on. This also covers the test of V78 that still waits for participants (FR-78-13). |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-98-01 | Search answers within 500 ms for a plan of 2,000 records on the local test database. |
| NFR-98-02 | Search returns only records of the signed-in person. A test signs in as a second person and finds nothing. |
| NFR-98-03 | The text typed in Search is not written to a log. |
| NFR-98-04 | WCAG 2.2 AA: the toolbar, chips and Search work with the keyboard and a screen reader; the number of results is announced. |
| NFR-98-05 | Light and dark mode and all three interface styles follow DESIGN.md. |
| NFR-98-06 | No page scrolls sideways, at any width from 360 px. |
| NFR-98-07 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-98-1 | A filter in use is always visible on the page, so that a short list never looks like missing data. |
| BR-98-2 | A new list page uses the shared toolbar, memory and draft rule. |
| BR-98-3 | Private reflections (journals, Daily Log, logs, assessments) are never part of Search. |

### Data and API

| Item | Change |
|---|---|
| Database | None planned. An index is added only if NFR-98-01 is not met |
| Server | `GET /api/search?q=…`: at most 5 results for each kind, with kind, id, code, title and parent title. Each kind also needs the person's permission for that page |
| Browser | A shared list memory, wider use of `FilterPanel` and `useSessionDraft`, a wider `CommandPalette` |

### Example: the Goals toolbar at 1,280 px

Today: two lines of filters, a line for Board/List, a line for the quick add, then the list.

After V98:

| Search | Filters | View |
|---|---|---|
| 🔍 Search goals… | Filters (1) ▾ | Board · List |

Status: In progress ✕ · Clear all

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-98-01 | On a 1,280 × 800 px screen the first row starts at most 500 px down on every list page, with no filter in use. |
| AC-98-02 | I can still use every filter that was there before. |
| AC-98-03 | I see which filters are in use and can remove one or all of them. |
| AC-98-04 | I search on Goals, open Today and press Back: my search and its results are there. The same is true for every list in scope. |
| AC-98-05 | I bookmark a filtered list and open it the next day: the same filters are in use. |
| AC-98-06 | I open Goals from the menu: I see all goals. |
| AC-98-07 | I type a task title, press Esc and open the form again: I can restore my text or discard it. The same is true for every form in scope. |
| AC-98-08 | After saving, no old text is offered. |
| AC-98-09 | After signing out, the next person on the same computer is not offered my text. |
| AC-98-10 | Ctrl K and a word from a goal, step, task, obstacle, partner, resource or message finds it and opens it. |
| AC-98-11 | Ctrl K never shows a journal entry or another person's record. |
| AC-98-12 | On a phone, the first person, resource or message starts at most 500 px down, and I can read every filter on Timeline. |
| AC-98-13 | The page title, the top bar and the menu use the same name on every page. |
| AC-98-14 | A new account does not see "The sidebar has a new order". |
| AC-98-15 | Creating, editing, sorting, dragging, bulk actions and archiving work as before. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Why in this order | Size |
|---|---|---|---|
| 1 Decide | D-98-1 to D-98-6; first round of FR-98-31 | The test can still change the plan | – |
| 2 Lists | WP1 and WP2 | Used every day; both change the same toolbar | Medium |
| 3 Forms | WP3 | Stops lost work; mostly existing parts | Small |
| 4 Search and polish | WP4, WP5 and WP6 | The only server change; phone pages reuse the toolbar of phase 2 | Medium |

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `components/common/FilterPanel.tsx`; a new shared hook for the list memory; `components/common/DataTable.tsx` (sorting and page from outside); the nine list pages |
| 3 | `hooks/useSessionDraft.ts`, `components/common/CrudModalForm.tsx`, the forms in scope |
| 4 | `components/common/CommandPalette.tsx`; a new search controller and service; `PartnersPage.tsx`, `HelpersPage.tsx`, `CommunicationBuilderPage.tsx`, the Timeline page; `Header.tsx`; `theme.ts` |

### Tests to add

- Unit: address to filters and back, unknown values; draft kept, restored, discarded, removed at sign-out.
- Backend: search by title and code, limits, archived records, permissions, a second person's data.
- Browser: the first row on each page at 1,280 px and 390 px; search, leave and Back on each list; Esc and restore on
  each form; Ctrl K for each kind.
- The browser tests of V86 and V95 to V97 still pass.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| People who filter all day need one more click | Filters in use show as chips; the panel starts open when a filter is in use, as today on Obstacles; checked in FR-98-31 |
| Large pages change at the same time as another agent's work | One page per commit, small pull requests, merge `main` first (CLAUDE.md) |
| Text on a shared computer | Drafts stay in the tab, belong to one account and go at sign-out (FR-98-16) |
| A search word stands in the browser history | Same as on most websites; the User Guide says so. Private reflections are not searchable |
| Search is slow with a large plan | Limits for each kind, measured in NFR-98-01, index if needed |
| Too much for one version | Each phase stands alone (D-98-1) |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-98-1 to D-98-6; accepts each phase |
| Test participants | Five people, at least two who read Khmer first |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V98

| Candidate | Why not now |
|---|---|
| Khmer review inside the app | Still valuable, and proposed since V86. It needs a reviewer's time more than a new design; a good V99 |
| Change status and priority inside every table | Useful, but it needs its own rules for blocked and completed records |
| A Columns button on every table | V96 and V97 already give titles room |
| Saved filters with a name | Bookmarks do this after FR-98-07; see first whether people use them |
| A Dashboard people can arrange themselves | Large; the Dashboard was reworked in V78 and V89 |
| Locking the screen after some minutes | Security rather than UX; its own small BRD (suggested in V92) |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-98-1 to D-98-6: option A; building not started yet | 24 Dec 2026 |
