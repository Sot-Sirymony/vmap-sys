# Business Requirements Document

> **Document note:** BRD **V158.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V158 is about **front-end speed in every theme**: typing and page changes on
> the large lists, and what a first visit downloads. It changes **no business rule, stored value or look**.
>
> **Source:** the product owner's request of 2 Jan 2027: "Write Next BRD version purpose improvement performance front
> end".
>
> **Checked against** `main` at `833b889`, by running the app (section 2). The live site and real devices were **not**
> measured, and no user was asked.
>
> **Document ID:** BRD_VMS_v158 · **Status:** Built in part (see section 13); UAT to do · **Date:** 2 Jan 2027

---

## 1. Executive Summary

- **Project Name:** Quick lists.
- **Problem:** on a slowed processor the Tasks page lags behind typing and pauses when opened. Khmer users download
  half as much again. Tasks and Vision Map still read every task.
- **What V158 does:** draws less work per keystroke and per page change, asks for less, and holds the gain with a check.
- **Business Objective:** a person with a large plan can search and move between pages without waiting.
- **Project Scope:** the web app; one added API read if phase 4 needs it.
- **Feasibility:** **Likely**. No new framework or hosting cost. The cause of the typing delay is not yet profiled, so
  the targets of section 3 are proposals.

## 2. Gaps found

### 2.1 How it was measured

A development container with no graphics card, PostgreSQL 16, Redis on, Java 21, the production build, and the test
plan of BRD V130 section 2.1 (600 tasks). **Slow phone:** 390 × 844, processor slowed 4 times, 6.4 Mbit/s, 150 ms delay,
empty cache, Modern theme (the default of a new account). Page changes: processor slowed 4 times, network not slowed,
one run each.

Limits of these figures:

- The app files came from the local server of `npm run measure:speed`, which uses HTTP/1.1. The order in which files
  arrive may differ on the live site, so no requirement rests on it.
- Chromium was the one already in the container, not the one the project's Playwright names.
- The server was built for this measurement only with compiler warnings not treated as errors (Java 21).

### 2.2 First visit (median of 3)

| Page | Largest content | Main thread blocked | App files |
|---|---|---|---|
| Today | 1.7 s | 0.45 s | 562 KB |
| Vision Map | 2.0 s | 0.23 s | 623 KB |
| Tasks | 2.5 s | 0.28 s | 563 KB |

This is within the 4 s of BO-130-1, which was missed when V130 recorded 6.8 to 8.1 s. The two were measured on
different machines, and this document does not say which change made the difference.

### 2.3 Gaps

| ID | Gap | Evidence | V158 |
|---|---|---|---|
| G-1 | Searching on Tasks lags | 8 letters typed, 5 runs: slowest response 168 to 216 ms, main thread blocked 0.7 to 1.0 s. Steps: 144 to 184 ms, 0.1 to 0.2 s | WP1 |
| G-2 | Opening a large list pauses | Tasks, computer: 0.9 s until the page stops changing, longest pause 0.41 s. Phone: 0.27 s longest. Obstacles, computer: 0.29 s longest | WP2 |
| G-3 | Khmer costs more to open | Today: 906 KB against 599 KB, largest content 2.0 s against 1.7 s. A second text file of 145 KB is fetched at about 3.9 s, also when the page needs none of it | WP3 |
| G-4 | Tasks and Vision Map read every task | 489 KB before compression on each, 375 KB of it tasks. It grows with the plan (FR-130-12 and FR-130-13, not built) | WP4 |
| G-5 | Today is above its data target | 179 KB against 150 KB (BO-130-2) | WP4 |
| G-6 | Nothing stops typing or page changes from getting slower | V130's limits in CI cover data of the daily pages, not response to a person | WP5 |

## 3. Business Objectives

Conditions of 2.1. The targets are proposals; none was tried.

| ID | Objective | Measure | Now | Target |
|---|---|---|---|---|
| BO-158-1 | Typing keeps up | Slowest response while searching Tasks, median of 5 | 208 ms | **Under 100 ms** |
| BO-158-2 | Large lists open without a long pause | Longest pause opening Tasks, computer | 0.41 s | **Under 0.2 s** |
| BO-158-3 | Khmer is near English | Extra app files on a first visit to Today | 307 KB | **At most 170 KB** |
| BO-158-4 | A page asks for little | Data for Today, and for Tasks, before compression | 179 KB, 489 KB | **At most 150 KB each** |
| BO-158-5 | First visit does not get worse | Figures of 2.2 | — | No worse |

## 4. Project Scope & Deliverables

**In scope:** Tasks, Steps, Goals, Obstacles, Vision Map and Today; how Khmer texts are loaded; a measure of typing and
page changes.

**Out of scope:** a new framework or UI library; a change of look; the Serenity items left open by V157 (G-4 to G-6
there); server speed (V154); hosting.

| ID | Deliverable |
|---|---|
| DL-1 | `npm run measure:speed` also records typing, page changes and Khmer |
| DL-2 | Changes of WP1 to WP4 |
| DL-3 | Limits in CI, a before-and-after table, UAT checklist, change log |

## 5. Assumptions & Constraints

- **Assumption, not checked:** a plan of 600 tasks is large but real (as in V130).
- **Assumption, not checked:** phones of users are about as slow as the slowed processor here.
- The stack of `CLAUDE.md` stays. The API changes only by adding; the Claude connector keeps working.
- Search must find the same records as today, and counts on filters and tabs must stay right.
- What a coach or a shared link may see does not change.

### 5.1 Decisions for the product owner

| ID | Question | Choices | Recommended |
|---|---|---|---|
| D-158-1 | How much to build? | **A.** All phases. **B.** Phases 1 to 3, without a server change | **A** |
| D-158-2 | Long lists | **A.** Draw only the rows near the screen. **B.** "Show more" by hand | **B** where a list already has pages: simpler, and find-in-page and screen readers work as now |
| D-158-3 | Khmer texts not needed by the open page | **A.** Fetch when a page needs them. **B.** Keep fetching them after 3 s | **A**: less data; a short wait on first opening another page |

## 6. Functional Requirements

| ID | Requirement |
|---|---|
| FR-158-01 | One command records typing response, page-change pauses and the Khmer first visit, with the conditions of 2.1. |
| FR-158-02 | Before any change, the typing and page-change delays of G-1 and G-2 are profiled and their causes written down. |
| FR-158-03 | A letter typed in a list's search box shows at once; the list may follow. |
| FR-158-04 | A change of search or filter redraws only the rows whose content or place changed. |
| FR-158-05 | A large list draws its first screen first and the rest without blocking typing or taps (D-158-2). |
| FR-158-06 | Going back to a list shows what it showed before while it reads again. |
| FR-158-07 | A Khmer first visit downloads only the texts of the menu and the open page (D-158-3). No English text shows where Khmer shows today. |
| FR-158-08 | The Tasks page asks only for the tasks it shows, with search, filters, order and counts answered by the server (FR-130-13). |
| FR-158-09 | Vision Map reads the tasks of a step when the step is opened (FR-130-12). |
| FR-158-10 | Today asks for at most 150 KB with the test plan. |
| FR-158-11 | CI fails when typing on Tasks, or the data of Tasks or Today, passes its limit. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-158-01 | No change of look; screenshots of the changed pages are compared in Light and Dark, computer and phone. |
| NFR-158-02 | Keyboard use and screen-reader names stay as they are. |
| NFR-158-03 | No new library without the product owner's approval. |
| NFR-158-04 | Existing tests expect the same behaviour; front-end coverage limits stay. |

- **BR-158-1:** Speed never changes what a person may do, what is saved, or whether text can be read.

## 8. User Acceptance Criteria

| ID | As a user… | Covers |
|---|---|---|
| AC-158-01 | I type in the Tasks search and each letter appears at once | FR-158-03, 04 |
| AC-158-02 | I open Tasks with a large plan and can tap straight away | FR-158-05 |
| AC-158-03 | I search and filter, and find the same records with the same counts as before | FR-158-04, 08 |
| AC-158-04 | I use VMS in Khmer and see Khmer on every page | FR-158-07 |
| AC-158-05 | I open a step on Vision Map and see all its tasks | FR-158-09 |

## 9. Timeline

No dates are set. Each phase ends with its figures.

| Phase | Work | Server change |
|---|---|---|
| 1 Measure and profile | FR-158-01, 02 | No |
| 2 Typing and page changes | FR-158-03 to 06 | No |
| 3 Khmer texts | FR-158-07 | No |
| 4 Ask for less | FR-158-08 to 10 | Yes, added reads only |
| 5 Keep it | FR-158-11, change log, UAT | No |

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| Server search or counts differ from the browser's | The same cases run against both before the browser's is removed |
| An older tab or the connector relies on the full list | The full list stays; the new read is added beside it |
| A Khmer text is missing for a moment | The page waits for its texts as pages do today; test per page |
| A typing limit in CI fails by chance | Limit set from repeated runs, with room above the measured value |

## 11. Project Team

| Role | Task |
|---|---|
| Product owner | Answers 5.1, runs UAT and accepts |
| Developer (Claude Code) | Measures, builds, tests and documents |

## 12. Project Sign Off Sheet

| Name | Role | Signature | Date |
|---|---|---|---|
|  | Product owner |  |  |

## 13. Results of part 1

Decisions taken as recommended: D-158-1 A, D-158-2 B, D-158-3 A.

**Causes found (FR-158-02).** Typing: the whole page was drawn again for each letter, a date formatter was made for
every date shown, and the first letter added the clear button. Opening Tasks: the page is drawn and committed in one
pass when the lists arrive. Khmer: every text was fetched 3 seconds after any page.

| Measure (processor slowed 4x, development machine) | Before | After | Target |
|---|---|---|---|
| Slowest response, searching Tasks | 280 ms | 88–112 ms (runs vary) | under 100 ms: **about met** |
| Slowest response, searching Steps | 216 ms | 72–88 ms | – |
| Longest pause opening Tasks, computer | 488 ms | 350–445 ms | under 200 ms: **not met** |
| Khmer texts and font, first visit of Today | 344 KB | 168 KB | 170 KB or less: met |
| Data for Today / Tasks | 180 / 491 KB | unchanged | 150 KB: **not built** |

**Built:** FR-158-01, -02, -03, -04 (Tasks), -05 (in part), -06 (Tasks, Steps, Goals, Obstacles), -07.

**Not built yet:** FR-158-08 (Tasks in pages from the server), FR-158-09 (a step's tasks read when opened),
FR-158-10 (smaller Today) and FR-158-11 (limits in CI).

**Trade-off.** In Khmer, pages are no longer fetched ahead, so the first opening of Tasks or the Vision Map in Khmer
also fetches that page's file and texts.

**Not checked:** screenshots in Light and Dark against the version before (UAT step 9).
