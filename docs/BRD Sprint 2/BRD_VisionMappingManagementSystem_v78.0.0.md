# Business Requirements Document

> **Document note:** BRD **V78.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V77.1.0. Everything in those documents stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request to improve UX/UI (21 Dec 2026), checked against `main`: `DESIGN.md`,
> `TODOS.md` (design reviews of 18 Dec 2026), `frontend/src/design/tokens.ts`, `frontend/src/styles/global.css`,
> `frontend/src/components/layout/Header.tsx` and the `docs/UX_TEST_*.md` plans. It builds on V77 (sidebar) and
> V77.1 (icons, logo and type sizes). Targets and proposed answers are for the product owner to confirm.
>
> This version replaces an earlier V78 draft on release readiness and monitoring, which the product owner parked.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v78.0.0 · **Status:** Decisions D-78-1 to D-78-4 answered (21 Dec 2026); FR-78-01 to FR-78-12 built (22 Dec 2026); FR-78-13 and FR-78-14 wait for participants ·
> **Date:** 21 Dec 2026

---

## 1. Executive Summary

V78.0.0 brings every main page into line with `DESIGN.md`, so each screen shows one clear next step. V77 fixed the
sidebar and V77.1 fixed icons, logo and type sizes. The pages themselves still break the design rules.

What a review of `main` shows:

- **The dashboard buries today's work.** It opens with two greetings and three counter panels; "Next up" starts
  below the fold.
- **Pages stack boxes and notices.** Obstacles shows five notices before its list, which starts about 800 px down on
  a 900 px screen.
- **Too many colours and buttons.** The app uses 8 status colour families where `DESIGN.md` allows 3 states, and
  some pages show two solid primary buttons.
- **Status relies on colour.** The Steps table marks overdue rows with a peach wash and has no date column.
- **UX tests were planned but not run.** The result tables in the 14 `UX_TEST_*.md` plans are empty.

V78 makes five changes: a task-first dashboard, one notice area per page, one primary button per page, three status
colours with words, and a round of usability tests to measure the result. No new feature, API or AI cost.

**The product owner answered decisions D-78-1 to D-78-4 on 21 Dec 2026, taking every proposed answer (Section 5.3).**

---

## 2. Project Background

### Current state (checked in the code, 21 Dec 2026)

The app shell is done; the pages inside it are not.

| Area | Done in V77 / V77.1 | Still open |
| --- | --- | --- |
| Sidebar and navigation | Grouping, Customise, signals, rail, phone bar | — |
| Logo, icons, fonts | One logo, concept icons, Nunito Sans, 7 type tokens | — |
| Uppercase labels | Removed (18 CSS rules, 5 components) | — |
| Dashboard | — | Two greetings, emoji, 12 stacked cards, tasks below the fold |
| Obstacles | — | Five notices before the list; two primary buttons |
| Status colour | — | 8 colour families in `design/tokens.ts`; row washes on Steps |
| Tables | — | Steps has no date column; targets like "2 / 1" read as fractions |
| Floating coach button | — | Covers the last table column and card corners |
| Usability tests | 14 test plans written | No results recorded |

### Problems addressed

Each gap breaks a rule in `DESIGN.md` or slows the user's path to today's work.

| # | Gap | Evidence | DESIGN.md rule broken | Impact |
| --- | --- | --- | --- | --- |
| U1 | Dashboard opens with greetings and counters, not tasks | FINDING-002, R2-006; `Header.tsx` adds "Welcome back" with an emoji | Next step is the one blue thing; no emoji; no stacked cards | Users scroll before they see what to do |
| U2 | Obstacles stacks five notices before the list | FINDING-007 | Space and lines before cards | List starts about 800 px down on a 900 px screen |
| U3 | Two solid primary buttons on a page | R2-001: Dashboard (New Task, Run a Streamline review), Obstacles (Add obstacle, Get help) | Exactly one primary button | Users cannot tell which action matters |
| U4 | 8 status colour families | R2-005; `design/tokens.ts`: moving, waiting, blocked, open, declined, done, idle, held | Three state colours; colour is a second signal | Colours carry meaning nobody can learn |
| U5 | Overdue shown by row wash only on Steps | R2-003; `global.css` `.row-overdue` | Don't colour whole rows; status in words | Colour-blind users miss overdue steps |
| U6 | Targets read as fractions | FINDING-009: "Partners agreed 2 / 1", "— / 80" | Plain words | Figures are misread |
| U7 | Coach button covers content | FINDING-010 | — | Last table column and card corners hidden |
| U8 | No usability evidence | 14 `UX_TEST_*.md` plans, all result tables empty | Test every new screen in Khmer at 390 px | Design choices are not checked with users |

---

## 3. Business Objectives

V78 succeeds when a user sees today's work on the first screen of every main page.

| ID | Objective | Metric | Target |
| --- | --- | --- | --- |
| BO-78-1 | Today's work first | "Next up" visible without scrolling on the dashboard at 1366×768 and 390 px | Yes on both |
| BO-78-2 | Faster to the list | Distance from the top of Obstacles to its first item | Under 300 px |
| BO-78-3 | One clear action | Main pages with more than one solid primary button | 0 |
| BO-78-4 | Fewer colours | Status colour families in `design/tokens.ts` | 8 → 3 plus neutral |
| BO-78-5 | Status without colour | Places where status is shown only by colour (washes, stripes) | 0 |
| BO-78-6 | Task success | Users who find today's first task in under 10 seconds (dashboard test) | 4 of 5 |
| BO-78-7 | Satisfaction | Median SUS score in the V78 usability test | 75 or more |

---

## 4. Project Scope & Deliverables

V78 changes how existing pages look and are ordered. It adds no page, API, migration or AI feature.

### Project Scope

**In scope**

- Dashboard, Obstacles, Steps and every main page that shows status or a primary button
- Status colour tokens and the chips, dates and tables that use them
- The header greeting and the floating coach button
- All interface styles (Classic, Modern, Liquid Glass, Tracker), light and dark, English and Khmer
- A usability test round before and after

**Out of scope**

- Production monitoring and hosting (the earlier V78 draft): parked for a later BRD
- The sidebar, icons and type sizes (done in V77 and V77.1)
- Build my plan steps 4 to 7 (V76, waits for D-76-1 to D-76-10)
- Exported PDF and Excel styling

### Project Deliverables

- Updated Dashboard, Obstacles and Steps pages, and the shared notice, button and status components
- Updated `design/tokens.ts` and `global.css`, and an extended `no-hardcoded-style.test.ts`
- `docs/UX_TEST_V78.md` with before and after results, and `docs/km-review-v78.csv`
- `docs/UAT_V78.md`

---

## 5. Assumptions & Constraints

### Assumptions

- The design review findings in `TODOS.md` still describe the current pages.
- Five participants per test round are enough to find the main problems; results are direction, not proof.

### Constraints

- `DESIGN.md` is the design source of truth; departures need the product owner's approval.
- Coverage minimums are never lowered without the product owner's approval.

### 5.3 Decisions for the product owner

Answered by the product owner on 21 Dec 2026; every proposed answer was taken.

| ID | Question | Decision |
| --- | --- | --- |
| D-78-1 | Which greeting stays on the dashboard, the header's or the page's? | The page's "Good morning / evening"; the header's "Welcome back" and emoji go on the dashboard |
| D-78-2 | What is the one primary action on Dashboard and on Obstacles? | Dashboard: "Start next task". Obstacles: "Add obstacle". New Task, Streamline review and Get help become outline buttons |
| D-78-3 | Which status families merge into which states? | done → good (green); waiting, blocked → warning (amber); declined → error (red); open, idle, held → neutral (grey); moving keeps the primary blue. Follow-up (21 Dec 2026): this applies to chips, badges and lozenges; chart fills stay one per status so every slice can be told apart |
| D-78-4 | Does Tracker keep its 14 px body, or follow `DESIGN.md` at 16 px? | Tracker keeps 14 px; `DESIGN.md` records it as the one exception |

---

## 6. Functional Requirements

Fourteen requirements in five work packages; eight are Must.

### 6.1 WP1 Dashboard

| ID | Requirement | Priority | Closes |
| --- | --- | --- | --- |
| FR-78-01 | Show one greeting only: the page's "Good morning / evening"; drop the header's "Welcome back" and its emoji on the dashboard | Must | U1 |
| FR-78-02 | Put "Next up" (today's tasks) first, above the measure panels | Must | U1 |
| FR-78-03 | Replace the 12 stacked cards with sections divided by space and thin lines; no card inside a card | Should | U1 |
| FR-78-04 | Write targets as words: "2 partners agreed, target 1" instead of "2 / 1" | Should | U6 |

### 6.2 WP2 Page structure

| ID | Requirement | Priority | Closes |
| --- | --- | --- | --- |
| FR-78-05 | Obstacles: merge the intro strip, count chips, "not on a step" banner and "blocked tasks" card into one notice area of at most two lines | Must | U2 |
| FR-78-06 | Apply the same one-notice-area pattern to every main page that shows more than one notice | Should | U2 |
| FR-78-07 | Keep the floating coach button clear of tables and cards: reserve space at the page foot, or dock it in the header on narrow screens | Should | U7 |

### 6.3 WP3 One primary action

| ID | Requirement | Priority | Closes |
| --- | --- | --- | --- |
| FR-78-08 | Each main page has exactly one solid primary button; other actions are outline or text buttons | Must | U3 |
| FR-78-09 | The product owner names the primary action per page, Dashboard and Obstacles first (D-78-2) | Must | U3 |

### 6.4 WP4 Status colour and tables

| ID | Requirement | Priority | Closes |
| --- | --- | --- | --- |
| FR-78-10 | Reduce status colours to three states (good, warning, error) plus neutral, and the primary blue for "in progress", in light and dark (D-78-3) | Must | U4 |
| FR-78-11 | Every status chip and date says its state in words; colour is the second signal | Must | U4, U5 |
| FR-78-12 | Add a target-date column to Steps and remove the overdue row wash and side stripe everywhere | Must | U5 |

### 6.5 WP5 Usability testing

| ID | Requirement | Priority | Closes |
| --- | --- | --- | --- |
| FR-78-13 | Run a 5-person usability test of Dashboard, Obstacles and Steps before and after V78, on a laptop and a 390 px phone, in English and Khmer | Should | U8 |
| FR-78-14 | Record results of the existing `UX_TEST_*.md` plans that were never run, starting with Today and Sidebar | Could | U8 |

---

## 7. Non-Functional Requirements

Every change must work in all four interface styles, both themes and both languages.

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-78-01 | Accessibility | Text contrast at least 4.5:1 and state colours at least 3:1, in light and dark (WCAG 2.2 AA) |
| NFR-78-02 | Accessibility | Status words are read out by screen readers; no state is shown by colour alone |
| NFR-78-03 | Khmer | Every changed screen is checked in Khmer at 390 px; new text gets a row in `km-review-v78.csv` |
| NFR-78-04 | Responsive | No sideways scroll at 360 px; buttons and inputs at least 44 px tall |
| NFR-78-05 | Design system | Colours, sizes and spacing come from tokens only; `no-hardcoded-style.test.ts` fails on a status colour outside the three states |
| NFR-78-06 | Quality | Coverage minimums stay as set (frontend lines 85%, branches 78%) |
| NFR-78-07 | No regressions | No route, API, permission or saved user setting changes |

---

## 8. User Acceptance Criteria

| ID | Criterion |
| --- | --- |
| AC-78-01 | On the dashboard at 1366×768 and at 390 px, "Next up" shows without scrolling, under one greeting with no emoji |
| AC-78-02 | On Obstacles, the first obstacle starts less than 300 px from the top of the page content |
| AC-78-03 | Each main page shows exactly one solid primary button |
| AC-78-04 | `design/tokens.ts` has three state colours plus neutral and primary; every chip shows its state in words |
| AC-78-05 | Steps shows a target-date column; no table row is washed or striped for status |
| AC-78-06 | The floating coach button covers no table column or card corner at 360, 768 and 1366 px |
| AC-78-07 | `UX_TEST_V78.md` records before and after results for five people each |

---

## 9. Project Timeline and Deliverables

### Project Timeline

The dashboard goes first because it is the page users open most after Today. Each gate must pass before the next
phase starts. The before-test in phase 1 gives the baseline for BO-78-6 and BO-78-7.

| Phase | Work packages | Deliverables | Gate to the next phase |
| --- | --- | --- | --- |
| 1. Decide | WP5 + decisions | D-78-1 to D-78-4 answered (done 21 Dec 2026); before-test with 5 users; Khmer check at 390 px | Decisions made |
| 2. Dashboard | WP1 | Next up first, one greeting, sections not cards, targets in words | Dashboard done in all 4 styles |
| 3. Pages | WP2 + WP3 + WP4 | One notice area, one primary button, three status colours, Steps date column | All tests green |
| 4. Verify | WP5 | After-test with 5 users, Khmer review, UAT and sign-off | — |

---

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
| --- | --- |
| Users used to the current colours lose their bearings | Show a one-time note, as V77 did for the sidebar; status words stay the same |
| Merging colours hides a difference people rely on | Check D-78-3 in the before-test; keep each state's own word on every chip |
| Four interface styles multiply the test work | Test Modern and Classic fully; Liquid Glass and Tracker by screenshot comparison |
| Khmer text grows longer in the merged notice area | Allow two lines; test at 390 px in Khmer first |

---

## 11. Project Team

### Stakeholders

| Role | Responsibility in V78 |
| --- | --- |
| Product owner | Answered 5.3 (21 Dec 2026); confirms targets, signs off |
| Development team | Builds WP1 to WP4 |
| Usability test moderator | `[TBC]` — runs FR-78-13 |
| Khmer reviewer | `[TBC]` — reviews `km-review-v78.csv` |

### Open questions

- Who runs the usability test, and who reviews the Khmer text?
- Do the targets in BO-78-1 to BO-78-7 fit?

---

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Signature | Date |
| --- | --- | --- | --- |
| `[TBC]` | Product owner | | |
