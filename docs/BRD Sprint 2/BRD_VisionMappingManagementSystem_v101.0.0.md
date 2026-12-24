# Business Requirements Document

> **Document note:** BRD **V101.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V100.0.0. Everything in those documents stays in force unless a requirement below changes it. V101 helps
> people **know where they are and get to their work sooner**: names for browser tabs, a quick way past the menu for the
> keyboard, a calmer Daily Log, and a Vision Map that starts with the plan. It does not remove a feature, a field or any
> data.
>
> **Source:** the product owner's request of 24 Dec 2026: "please advise write next BRD v101 for recommend improve
> UX/UI on current system".
>
> **How the request was read:** as for V98 to V100, this document advises what to improve next, and looks only at what
> those three do not cover. Section 11 lists what was considered and left out.
>
> **Checked against** `main` at `48e778c`, by **using the running app** in a browser with an example plan. 32 pages were
> opened at 1,280 × 800 px in light and dark mode and at 390 × 844 px, each with an automatic accessibility check
> (axe-core, WCAG 2.2 A and AA). Keyboard use was tried by hand-written steps in the browser, not with a real screen
> reader. Nothing is built yet.
>
> **V97** is a draft. **V98**, **V99** and **V100** are approved but not built. V101 needs none of them; see section 9.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v101.0.0 · **Status:** Decisions D-101-1 to D-101-5 answered by
> the product owner (each with option A, 24 Dec 2026); not built, waiting for the product owner's go-ahead ·
> **Date:** 24 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V101 does |
|---|---|---|
| P-1 | **Every page has the same name in the browser:** "Vision Mapping Management System". Three open tabs look alike, and so do the entries in the history and the bookmarks | Each page has its own name, such as "Tasks \| Vision Map" |
| P-2 | **The keyboard needs 27 presses of Tab to reach the page**, on every page tried. After choosing a page in the menu, the focus stays in the menu | "Skip to the page" as the first stop, and the focus moves to the new page |
| P-3 | **Verses have no text for a screen reader.** On the Daily Log each verse is announced only as "Verse 1", "Verse 2" | The verse itself is read |
| P-4 | **The Daily Log is 2,277 px long with four blue buttons**, although DESIGN.md allows one on a page. The verses stand squeezed into the right half of their box | One step open at a time, one blue button, verses over the full width |
| P-5 | **On the page of a dream, the plan starts below the first screen** the first time: at about 790 px of 800. Filters, two rows of tools and a help box come first. With 29 tasks the page is 6,077 px long | The plan starts in the upper half, and opens at the level of steps |

**P-3 and the squeezed verses are defects.** Both are small.

### Before and after

| | Today | After |
|---|---|---|
| Different browser names on the 32 pages checked | 1 | **32** |
| Presses of Tab to reach the page | 27 | **2** |
| Blue buttons on the Daily Log | 4 | **1** |
| Daily Log on opening, computer | 2,277 px | **at most 1,200 px** |
| Start of the plan on a dream's page, 1,280 × 800 px | about 790 px | **at most 400 px** |

"After" is what the requirements ask for. It was not tried in the browser.

**The product owner chose option A for every decision on 24 Dec 2026.** Phase 2 (names and keyboard) is small and helps on every page.

**The advice of V100 still stands, more strongly:** this is the fifth document in a row without building. The findings are
getting smaller, and the approved versions will change many of the pages checked here. Please **build V100 phase 2 and
V98 phase 2 before asking for a V102**.

## 2. Project Background

### 2.1 Where am I?

| Checked | Result |
|---|---|
| Name in the browser tab on 32 pages | The same on all. A helper to set it (`usePageTitle`) is in the code, but no page uses it |
| WCAG 2.4.2 "Page Titled" (level A) | The automatic check passes, because a name exists. The rule asks for a name that **describes** the page, so it is not met |
| Pressing a page in the menu | The focus stays on the menu entry. No code was found that tells a screen reader that the page changed |
| Way to skip the menu | None was found. 27 presses of Tab on Today, Tasks and Vision Map (WCAG 2.4.1, level A, asks for a way past repeated parts; headings and landmarks help screen readers, but not people who only use the keyboard) |

People who know them can use the shortcuts of BRD 41 (for example `j` and `k` in lists). They do not help in reaching
buttons or filters.

### 2.2 Daily Log

The page is meant for "a few minutes each morning and evening". On opening it shows everything at once:

| Part | Content |
|---|---|
| Read | The chapter in a box of 360 px that scrolls inside the page. The verses start in the middle of the box; the left half is empty |
| Capture | 4 fields |
| Plan | One field, the Next dream step, top 3 |
| Execute | Empty until there is a top 3 |
| Reflect | "This evening", also in the morning |

- There are **four blue buttons**: I have read it, Save verse, Save action, Save reflection.
- After "I have read it" the page stays the same length and in the same place. The next step is not pointed out.
- Each verse is a button with the label "Verse 1". The label **replaces** the text, so a screen reader never reads the
  verse.
- The verse numbers are 10.5 px. The smallest size in DESIGN.md is 12 px.
- An untouched page says "Streak: 0 day(s)" in blue, the colour for actions.

Since V71, Read and Capture can also be done on Today, and Reflect in Close the day. The page is for those who like to
do it in one place.

### 2.3 The page of a dream on the Vision Map

From top to bottom at 1,280 × 800 px: title, 4 tabs, filter panel (186 px), path, view switch with two buttons, search
row with seven tools, the **Keys** help box (about 185 px, on the first visit), then the plan.

- The tree opens with every goal, step and task: 6,077 px, more than seven screens, for 1 dream with 29 tasks.
- "Tree" and "Timeline" stand below tabs named "Map" and "Timeline".
- "Management report" stands as a button beside the title and as a tab below it.
- V98 tidies the lists and the Timeline tab, not this page.

### 2.4 Accessibility check

27 of 32 pages passed without a finding on a computer, in light and in dark mode; all 32 passed on a phone. The five
with findings (a dream's page, Goals, Steps, Tasks, Timeline) have only one kind: targets smaller than 24 px, already
covered by V98 (S-5).

### Strengths (keep)

- Contrast is right on every page checked, in light and in dark mode.
- After closing a dialog the focus returns to the button that opened it.
- Each page has exactly one main heading.
- The tree remembers which branches were closed, for each dream.
- Cards on the board can change their status without dragging.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-101-1 | People find the right tab, bookmark and history entry | Every page has its own name, in the chosen language |
| BO-101-2 | The keyboard gets to the page at once | At most 2 presses on every page |
| BO-101-3 | The Daily Log feels like a few minutes | One step and one blue button in view |
| BO-101-4 | The Vision Map shows the plan first | The plan starts within 400 px on a computer |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The browser name of every page, also the pages before sign-in and the shared pages.
- The skip link, the focus after a change of page, and telling a screen reader about it.
- The layout and behaviour of the Daily Log page.
- The top of a dream's page on the Vision Map, and which branches are open at first.

**Out of scope**

- What the Daily Log asks, its rules and the streak; the Daily Log card on Today.
- The rows of the tree, the Timeline and the Management report.
- Lists, their toolbars and small targets (V98).
- Names shown on the page and in the menu (V98, D-98-6).
- New keyboard shortcuts.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-101-1 | A name for each page in English and Khmer |
| DL-101-2 | Skip link and focus after a change of page |
| DL-101-3 | The Daily Log as five steps, one open at a time |
| DL-101-4 | A shorter top on the page of a dream |
| DL-101-5 | Tests, CHANGELOG, User Guide, Khmer drafts (`docs/km-review-v101.csv`), `docs/UAT_V101.md` |

## 5. Assumptions & Constraints

### Assumptions

- Some people keep more than one VMS tab open. How many was not measured.
- Most people do the first Daily Log steps in the morning and Reflect in the evening, as the page itself says.

### Constraints

- The stack does not change. **No new library, no migration, no new endpoint.**
- Bookmarks and links go on working.
- "One solid button on each page" and the type sizes of DESIGN.md apply.
- The browser keeps names in its history. A name must not show private text (BR-101-1).
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-101-1 | How much of this to build? | **A.** All, in three building phases. **B.** Only names and keyboard (phase 2) and the two defects of the Daily Log. | **A** | **A** (recommended; chosen by the product owner) |
| D-101-2 | May the title of a dream, goal, step or task stand in the browser tab? | **A.** Yes: "Prepare one concept note \| Vision Map". **B.** No: only "Goal \| Vision Map". | **A**: it is what people look for. On a shared computer others can read it in the history, so partners, journals and logs never show a title | **A** (recommended; chosen by the product owner) |
| D-101-3 | How does the Daily Log open? | **A.** The next step not yet done is open; the others show one line and open with a press. **B.** All open, as today, but with one blue button. | **A** | **A** (recommended; chosen by the product owner) |
| D-101-4 | When does Reflect open by itself? | **A.** From 5 p.m. in the person's time zone, or when all other steps are done. **B.** As soon as the steps before it are done. | **A**: "Did I live it out today?" makes no sense at 8 in the morning. It can always be opened by hand | **A** (recommended; chosen by the product owner) |
| D-101-5 | How far is the tree open on the first visit to a dream? | **A.** Up to 15 tasks: all open. More: goals and steps, tasks closed with their number. **B.** Always all open, as today. | **A**: the plan fits on one or two screens. After that the tree remembers each person's choice, as today | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

The requirements are written for option A of every decision.

### 6.1 WP1 Names and keyboard

| ID | Requirement |
|---|---|
| FR-101-01 | Each page sets its own browser name: "name of the page \| Vision Map". The name is the one in the menu; after V98 the page title says the same. |
| FR-101-02 | The page of a dream, goal, step or task uses its title (D-101-2), cut after 60 characters. The name changes when the title is changed. |
| FR-101-03 | Pages before sign-in, shared pages and the "not found" page have names too. A shared page shows no title of a plan. |
| FR-101-04 | The names follow the language when it is changed. |
| FR-101-05 | The first stop of the keyboard on each page is **Skip to the page**. It shows when it has the focus, and moves the focus to the page. |
| FR-101-06 | After a change of page the focus goes to the main heading, without a visible frame around it, and a screen reader reads the name. It does not happen when only a filter, a tab inside a page or a search word changes. |
| FR-101-07 | Going back returns to the place on the page where the person was, when the browser still knows it. |

### 6.2 WP2 Daily Log

| ID | Requirement |
|---|---|
| FR-101-08 | The page shows five steps in order. One is open; the others are one line each, with their state in words and, when done, a short result such as the verse reference. |
| FR-101-09 | When a step is saved it closes, and the next open step opens with the focus on its heading. Nothing opens or closes while someone types. |
| FR-101-10 | Only the open step has a blue button. |
| FR-101-11 | Any step can be opened at any time, also a done one, to read or change it. More than one may be opened by hand; then only the first of them that is not done has the blue button. |
| FR-101-12 | Execute shows "Nothing to score: no top 3 today" in its line and is passed over when there is no top 3. |
| FR-101-13 | Verses stand over the full width of the box, one below the other, at 16 px with numbers of at least 12 px. The chapter does not scroll inside a box of its own. "I have read it" stays in view at the bottom while the chapter is open. |
| FR-101-14 | A screen reader reads the number **and the text** of each verse, and whether it is chosen. |
| FR-101-15 | Choosing a verse shows **Capture this verse** at the bottom, which opens step 2 with the verse filled in. |
| FR-101-16 | The streak is grey text, and shows from the first day on. The words follow the number: "1 day", "2 days". |

### 6.3 WP3 The page of a dream

| ID | Requirement |
|---|---|
| FR-101-17 | On a computer the plan starts at most 400 px from the top at 1,280 × 800 px, without open filters. |
| FR-101-18 | The filters for area, priority, status and archived stand behind **Filters**, as in V98. The choice of the dream stays in view. |
| FR-101-19 | Search, Needs attention, Due this week, Filters and one **View** menu stand in one row. The menu holds Hide completed, Fold, Select, the assistant, the dream panel and Tree help. A choice that is on shows as a chip. |
| FR-101-20 | Tree help is closed at first. A small line "Press ? for the keys" stands below the tree until it was opened once. |
| FR-101-21 | On the first visit to a dream the tree opens as decided in D-101-5. A closed step shows its number of tasks and how many are late or blocked. |
| FR-101-22 | "Management report" beside the title goes; the tab stays. Tree and Timeline are no longer offered twice: one way to each view stays, and old links lead there. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-101-01 | WCAG 2.2 AA; in particular 2.4.1 (skip), 2.4.2 (names), 2.4.3 (order of focus) and 4.1.2 (names of buttons). |
| NFR-101-02 | The three main ways (menu to page, one full Daily Log, find a task in the tree) are tried with one real screen reader. |
| NFR-101-03 | The Daily Log and the tree do not load slower than today. |
| NFR-101-04 | Nothing scrolls sideways, at any width from 360 px. |
| NFR-101-05 | Light and dark mode and all three interface styles follow DESIGN.md. |
| NFR-101-06 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-101-1 | The browser name never shows text from journals, logs, verses, messages, reviews or assessments, nor the name of a partner or participant. |
| BR-101-2 | A new page cannot be added without a name of its own; a test checks it. |
| BR-101-3 | Which steps of the Daily Log are required, and how the streak counts, does not change. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server | None |
| Browser | Names, skip link, focus, the Daily Log page, the top of the dream page |

### Example: the Daily Log at 8 in the morning

> **Daily Log** · 1 of 4 done · 6 days in a row
> ✓ 1 Read: Proverbs 24
> **2 Capture: your verse of the day**
> Reference … In my own words … **[Save verse]**
> 3 Plan · not done
> 4 Execute · nothing to score yet
> 5 Reflect · this evening

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-101-01 | With Today, Tasks and a goal open in three tabs, I can tell them apart by their names. |
| AC-101-02 | In Khmer the names are in Khmer. |
| AC-101-03 | No name in my browser history shows a journal text or a partner's name. |
| AC-101-04 | I press Tab once: I see "Skip to the page". I press Enter, then Tab: I am on the first button of the page. |
| AC-101-05 | After choosing Goals in the menu with the keyboard, the next Tab goes to the first button of Goals. |
| AC-101-06 | Typing in a search box or changing a filter never moves my focus. |
| AC-101-07 | A screen reader reads the text of a verse. |
| AC-101-08 | The Daily Log opens at the first step that is not done, with one blue button. |
| AC-101-09 | I finish the whole Daily Log without looking for the next step. |
| AC-101-10 | In the morning Reflect is closed; I can still open it. |
| AC-101-11 | On a dream's page on my laptop I see goals without scrolling. |
| AC-101-12 | In a dream with 29 tasks I first see goals and steps, with the number of tasks. What I open stays open next time. |
| AC-101-13 | Every tool of the tree is still there, and old links to the Vision Map and its timeline work. |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-101-1 to D-101-5 | – |
| 2 Names and keyboard | WP1; FR-101-14 and the width of the verses (FR-101-13) as defects | Small |
| 3 Daily Log | The rest of WP2 | Medium |
| 4 The page of a dream | WP3 | Medium |

### Order with V97 to V100

| Order | Build | Why |
|---|---|---|
| 1 | V100 phase 2 (never blank), **with V101 phase 2** | Both change the frame around all pages, and both correct defects |
| 2 | V98 phase 2 (lists) | Brings the **Filters** panel that V101 phase 4 uses |
| 3 | V98 phase 3 with V99 phase 2 (typed text and forms) | The same form dialog |
| 4 | V100 phase 4 (done and undone) | Uses the lists after V98 |
| 5 | V101 phases 3 and 4 | Used often, but not broken |
| 6 | V99 phase 3 with V100 phase 3 (first minutes, quick to open) | Both shape the first impression; sooner if many new people are invited |
| 7 | V98 phase 4 (search, phone pages) | The only larger server change |

V97 is small and fits anywhere after its decisions.

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `hooks/usePageTitle.ts`; `components/layout/AppLayout.tsx`; `App.tsx`; `nav-items.ts` (as the source of names); `pages/RecordDetailPage.tsx`; `pages/DailyLogPage.tsx`; `i18n/km.ts` |
| 3 | `pages/DailyLogPage.tsx`, its cards moved to `components/daily-log/` |
| 4 | `pages/DreamDetailPage.tsx`; `components/vision-map/VisionMapTree.tsx`; `components/vision-map/tree/TreeToolbar.tsx` |

### Tests to add

- Unit: each route has a name of its own; private pages show no private text; skip link; focus after a change of page, and
  none after a filter; the open step for each state and time of day; the first fold with 15 and with 16 tasks.
- Browser: presses of Tab on each page in the menu; a full Daily Log on a computer and a phone; the start of the plan in
  pixels; the accessibility check on all 32 pages, as done for this document.
- Tests that look for "Verse 1" as a button name, or for the present tools of the tree, are updated.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Moving the focus disturbs people who type or filter | Only on a real change of page (FR-101-06), with a test |
| Titles in the browser history are seen by others | D-101-2 B is the careful choice; private pages never show text (BR-101-1) |
| People who liked the whole Daily Log on one page | Any step can be opened, and several at once |
| Tools of the tree are harder to find in a menu | Choices that are on show as chips; the User Guide shows the new places |
| A closed branch hides a late task | Closed steps show how many tasks are late or blocked |
| More approved documents than the team can build | See the advice in section 1 |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-101-1 to D-101-5; accepts each phase |
| Content advisor | Checks the order and the evening rule of the Daily Log |
| UAT testers | One person who works with the keyboard; one who does the Daily Log every day |
| Khmer reviewer | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V101

| Candidate | Why not now |
|---|---|
| Khmer review inside the app | Still waits for a reviewer |
| A shorter Dashboard (3,310 px, 14 headings) | Many of its blocks can be judged only with weeks of real data; ask the people who use it first |
| Shorter Appearance (3,462 px; 5,414 px on a phone) and Account pages | Visited rarely |
| Shorter Work Style page (4,951 px on a phone) | A questionnaire that is filled in once |
| Locking the screen after some minutes | Security; proposed in V92 as its own small BRD |
| A short round of UAT on the most used pages | **Not a BRD, but the best next step after building:** 877 boxes in the UAT files are empty |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-101-1 to D-101-5: option A; building not started yet | 24 Dec 2026 |
