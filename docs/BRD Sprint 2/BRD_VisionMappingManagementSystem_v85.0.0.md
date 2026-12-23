# Business Requirements Document

> **Document note:** BRD **V85.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V84.0.0. Everything in those documents stays in force unless a requirement below changes it. It changes
> how the **Vision Map Tree** (FR-TRE-01 to FR-TRE-09; V16, V29, V47) and the page around it (`/dreams/:id`) look
> and work on a **phone**. Desktop and tablet layouts do not change. It does not remove a feature, a rule, a field or
> any data.
>
> **Source:** the product owner's request of 22 Dec 2026, "write new BRD for improve current tree of vision map under
> page of vision map to support on mobile responsive and fit easy use on mobile device screen".
>
> **Checked against** `main` at `40adb53c`, in a real browser (Chromium, iPhone 13 at 390 × 664 and an Android
> phone at 360 × 760), with a sample plan of 1 dream, 3 goals, 6 steps and 8 tasks with ordinary titles. Files read:
> `components/vision-map/VisionMapTree.tsx` (815 lines), `tree/TreeToolbar.tsx`, `tree/TreeRowParts.tsx`,
> `tree/useRowDrag.ts`, `pages/DreamDetailPage.tsx` (723 lines), `components/record-detail/*`,
> `styles/global.css` (the FR-28.3 phone block near line 4142 and the BRD 47 phone block near line 6165),
> `e2e/pages.e2e.ts`, `DESIGN.md`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v85.0.0 · **Status:** Built and verified on `mony69` (phases 2 to 6, 23 Dec 2026); awaiting UAT on real phones and the Khmer review ·
> **Date:** 22 Dec 2026

---

## 1. Executive Summary

DESIGN.md says "daily check-ins happen on phones", and the Tree is where a user checks and moves their plan. On a
phone today the Tree is close to unusable:

- **Titles break into one or two letters per line.** "Become a strong AI-assisted public health researcher" shows as
  "Bec / ome / a / stro / ng …". The status menu, progress and ⋮ button stay on the title's line and squeeze the
  title to about 7 pixels wide. One task row is up to 912 pixels tall, more than one full screen.
- **The tree starts below the first screen.** Page title, a report button, two sets of tabs, the dream picker, two
  Filters buttons, the breadcrumb and the keyboard help come first. The first goal row is 1,844 pixels down.
- **Nothing is big enough to tap.** None of the 72 tree controls reach the 44 × 44 pixel touch size that DESIGN.md
  and NFR-ACC-04 require (arrows 32, ⋮ 36, status 31, progress box 28, "Custom" 20 pixels tall).
- **Keyboard help on a touch screen.** A "Keys" panel (↑ ↓, Enter, N, /, *) opens on the first visit inside the
  sticky toolbar. While it is open the pinned parts leave 96 of 664 pixels for the tree, about one row.
- **The edit drawer overlaps itself.** In the record drawer opened from a row, the title, Description and
  "+ Obstacle / Partner / Message" are drawn on top of the Details fields.

The cause of the first problem is a conflict, not a missing design: FR-TRE-04 already promises "title, status and
progress first; owner, date and Late/Blocked on a second line on phones", and the FR-28.3 styles do that. A later
BRD 47 phone block in the same stylesheet puts everything back on one line and wins. The phone test checks only that
nothing scrolls sideways, which the squeezed titles pass, so it was not caught.

V85 makes the Tree **phone-first on small screens** in five parts:

1. **A row you can read**: the title gets its own full line; status and progress go on the line below; owner,
   date and Late/Blocked follow in small text (restores FR-TRE-04).
2. **The tree first**: on a phone the page opens with the dream's name and its tree on the first screen. Duplicate
   controls go; the Dream panel moves behind one button.
3. **Made for thumbs**: every control at least 44 × 44 pixels; status and progress change in a bottom sheet with
   large choices; reorder with Move up / Move down, because drag and drop does not work by touch.
4. **Room for deep levels**: narrow indents with a coloured level line, and **Show only this goal** to work on one
   branch at a time.
5. **Tests that see what a person sees**: phone checks at 320, 360 and 390 pixels for title width, row height, tap
   size, first-screen content and overlap.

## 2. Project Background

### Current state (measured 22 Dec 2026, sample plan of 26 rows)

| What | iPhone 390 × 664 | Android 360 × 760 | Target |
|---|---|---|---|
| Width of a task title | 7 px (1–2 letters per line) | about 5 px | the whole row width less the arrow and ⋮ |
| Height of one task row (titles of 3 to 11 words) | 576–912 px | similar | at most 120 px |
| Height of the whole page, all rows open | 11,658 px (about 17 screens) | 11,211 px | at most 4,500 px |
| Height of the page folded to Goals only (3 rows) | — | 5,772 px | at most 1,800 px |
| Where the first goal row starts | 1,844 px down | similar | on the first screen |
| Tree controls at least 44 × 44 px | 0 of 72 | 0 of 72 | all |
| Screen left for rows with the Keys help open | 96 of 664 px | — | at least 60% of the screen |
| Sideways scroll | none | none | none (keep) |

| Area | What it does today |
|---|---|
| Page above the tree (`DreamDetailPage.tsx`) | Header "Dreams"; page title "Vision Map" and a subtitle; a **Management report** button; tabs **Map / Timeline / Management Report**; a card with the dream picker and **Filters**; a breadcrumb; a **Tree / Timeline** switch; **Show assistant**. |
| Tree toolbar (`TreeToolbar.tsx`) | Sticky. **Find in plan**, a second **Filters** button, **⋯ More tree tools** (Expand all, Collapse all, Goals only, Down to steps, Help). |
| Help | The "Keys" panel opens itself on the first visit and lives inside the sticky toolbar (`map-help`). It lists keyboard keys and the progress colours. |
| Row | Arrow, tick box space, title with code and badges, status menu, progress (bar or a % box with "Custom"), Late/Blocked markers, ⋮ menu (for example Break into smaller tasks, Edit, Archive). |
| Indents | Each level adds 4 px margin and 8 px padding on a phone, with a fading line on the left. |
| Reorder | HTML drag and drop (`useRowDrag.ts`), which touch screens do not fire. |
| Add | "+ Add goal / step / task" links, 28 px tall, open an inline add row. |
| Edit | **Edit** in ⋮ opens the record drawer full screen, with **Mark complete** and **Close** pinned at the bottom (V71). |
| Dream panel | Commitment, Share with a partner, **Build my plan** and Plan checklist come after the tree on a phone. |
| Styles | Two phone blocks for the same rows: FR-28.3 (two-line row, near line 4142) and BRD 47 (one-line row, near line 6165). The later one wins. |
| Tests | `pages.e2e.ts` opens `/dreams/:id` at 390 px and checks for sideways scroll and accessibility only. |

### Strengths of the current feature (keep)

1. One accessible tree (`role=tree`, levels, expanded state), with keyboard support on desktop.
2. Find, quick filters, fold choices and Select work the same on every screen size.
3. Status and progress can be changed on the row without opening a form, with **Saved** feedback.
4. Late and Blocked are shown in words, not only in colour.
5. Folds, filters and Select are remembered per dream.
6. No sideways scroll on any phone width.

### Gaps and complexity (change)

1. Two competing phone layouts; the wrong one wins and makes titles unreadable.
2. Page header, duplicate tabs and filters push the tree off the first screen.
3. Controls are too small for a finger.
4. Desktop-only help (keyboard keys) shows on touch screens and can cover the tree.
5. Reorder needs a mouse.
6. Deep levels lose width at every step, with no way to focus on one branch.
7. The edit drawer's layout overlaps on a phone.
8. No test checks what a person actually sees on a phone.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-85-1 | Readable rows | An 11-word task title at task level shows on at most 3 lines at 360 px; a task row is at most 120 px tall. |
| BO-85-2 | Tree first | On a 390 × 844 phone, the dream row and the first goal row are visible without scrolling. |
| BO-85-3 | Easy to tap | Every control in the tree and its toolbar is at least 44 × 44 px. |
| BO-85-4 | Room to work | Pinned parts (header, toolbar, bottom bar) never take more than 40% of the screen height. |
| BO-85-5 | Fast phone check-in | Change a task's status in 2 taps; set progress in 3 taps; mark a task done in 2 taps. |
| BO-85-6 | Shorter page | The sample plan, all open, is at most 4,500 px tall at 390 px (today 11,658). |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**
- The Tree on `/dreams/:id` below 600 px wide (phones, in portrait and landscape), down to 320 px.
- The page parts above and below the tree on a phone: header, tabs, dream picker, filters, breadcrumb, Tree /
  Timeline switch, Dream panel, assistant button.
- The record drawer when opened from the Tree on a phone (layout only).
- The phone help text, the Khmer drafts and the tests for all of the above.

**Out of scope**
- The layout at 600 px and wider (tablet and desktop), except fixes that the shared styles force.
- The Timeline view, the Management Report and saved reports on a phone (a possible V86).
- New data, new fields or new API endpoints. Reorder uses the existing reorder call.
- A native or installable mobile app.

### Project Deliverables

1. Decisions D-85-1 to D-85-5 answered by the product owner.
2. One phone layout for tree rows (the conflicting block removed) and the readable row.
3. The tree-first page header on phones and the Dream panel behind a button.
4. Touch controls: 44 px targets, the status and progress sheet, Move up / Move down, the phone help.
5. Narrow indents and **Show only this goal**.
6. The drawer overlap fixed.
7. Phone tests at 320, 360 and 390 px; Khmer drafts (`docs/km-review-v85.csv`); user guide and changelog.

## 5. Assumptions & Constraints

### Assumptions
- Phone use is mostly a check-in: see what is late or blocked, change a status, set progress, add a task. Building a
  whole plan still happens mostly on a desk (Build my plan, V53).
- Users have plans of 10 to 150 rows; titles are usually 3 to 12 words, in English or Khmer.
- Phones are 320 to 430 px wide in portrait; the browser is Safari or Chrome.

### Constraints
- Follow `DESIGN.md`: one solid button per screen, status in words, every button at least 44 px tall, text sizes
  only from the seven tokens, inputs at 16 px so iPhone Safari never zooms, no emoji.
- Khmer never clips (NFR-ACC-04); Khmer text is about 30% wider, so rows wrap by word, never by letter.
- Keyboard and screen reader support stays as it is (NFR-ACC-02); the tree keeps `role=tree`.
- `styles/global.css` and `DreamDetailPage.tsx` are shared with the other agent's branch: keep the phone tree
  styles in **one** block marked "V85 phone tree", and keep page changes small (AGENTS.md rule 4).
- Coverage minimums are not lowered.

### 5.3 Decisions for the product owner

| ID | Question | Options | Answer (22 Dec 2026) |
|---|---|---|---|
| D-85-1 | How are deep levels shown on a phone? | **A.** Narrow indents (at most 12 px per level, 36 px in total), a coloured level line, and **Show only this goal** (or step) in the ⋮ menu, with a "Back to the whole dream" bar. **B.** Drill-in like a file browser: the dream shows only its goals; tapping a goal opens a screen with its steps, and so on, with a back arrow. | **A** (recommended) |
| D-85-2 | How are status and progress changed on a phone? | **A.** Tap the status chip: a bottom sheet with the six statuses as large buttons, and for a task the progress as 0 / 25 / 50 / 75 / 100% buttons plus a box for any number. **B.** Keep the menu and the % box on the row, made 44 px tall. | **A** (recommended) |
| D-85-3 | How is the order changed by touch? | **A.** **Move up**, **Move down** and **Move to…** (pick another parent) in the ⋮ menu, with Undo in the toast. **B.** A drag handle that works by long press. | **A** (recommended) |
| D-85-4 | How much of the page header stays on a phone? | **A.** One compact line with the dream picker as the page title and a single **Filters**; the tabs **Map / Timeline / Report** once; the separate Management report button, the subtitle and the Tree / Timeline switch are hidden on phones (the tabs already do the same); the Dream panel opens from a **Dream details** button. **B.** Remove only the exact duplicates (report button, second Filters) and keep the rest. | **A** (recommended) |
| D-85-5 | What does a tap on a row do? | **A.** A tap on the title opens the record drawer (rename is inside it); the arrow folds and unfolds; the chip changes status. **B.** A tap on the title renames in place, as double-click does on desktop; Edit stays in ⋮. | **A** (recommended) |

## 6. Functional Requirements

All requirements apply below 600 px wide unless they say otherwise.

### 6.1 WP1 A row you can read

| ID | Requirement |
|---|---|
| FR-85-01 | There is one phone layout for tree rows. The BRD 47 phone block that puts title, status, progress and ⋮ on one line is removed, and the FR-28.3 block is replaced by the V85 rules below. Desktop rows do not change. |
| FR-85-02 | **Line 1**: arrow, title, ⋮. The title takes all the space between them and wraps by word, never inside a word. A title longer than 3 lines ends with "…"; the full title is in the drawer and is read in full by screen readers. |
| FR-85-03 | **Line 2**: the status as a chip in words (with its colour dot) and the progress as a bar with the % in words. A "Custom" progress shows as "40% (set by you)". |
| FR-85-04 | **Line 3**, small text, only when there is something to say: owner · due date in words ("Due in 3 days", "5 days overdue") · Late or Blocked as a word marker. The blocker reason shows on a blocked task, at most 2 lines. |
| FR-85-05 | The code (D-001, T-004), Moonshot, Rank, priority and Complex badges are hidden on phone rows, as today, and shown in the drawer. Priority **High** and **Critical** show as a small word marker on line 3. |
| FR-85-06 | The dream row shows the area, the dream title (up to 3 lines) and one summary line: "2 late · 1 blocked · 2 due this week", each part a 44 px tall filter button. Success definition and thumbnail are hidden on phones. |

### 6.2 WP2 The tree first

| ID | Requirement |
|---|---|
| FR-85-07 | On a phone, the page opens with the dream's name and its tree on the first screen: header, one compact dream line, the tabs, the tree toolbar, then the rows (D-85-4). |
| FR-85-08 | Duplicates are removed on phones: one **Filters** (the tree toolbar's, holding the page's priority and status filters too); one set of view tabs; no separate **Management report** button. |
| FR-85-09 | The Dream panel (commitment, Share with a partner, **Build my plan**, Plan checklist) opens from a **Dream details** button on the dream row, as a bottom sheet. **Build my plan** stays the one solid button in that sheet. |
| FR-85-10 | **Show assistant** moves into the ⋯ More tree tools menu on phones; the floating assistant button keeps its place above the bottom bar and never covers the last row (V78 FR-78-07). |

### 6.3 WP3 Made for thumbs

| ID | Requirement |
|---|---|
| FR-85-11 | Every control in the tree and its toolbar is at least 44 × 44 px to touch (the visible icon may be smaller). Neighbouring controls are at least 8 px apart. |
| FR-85-12 | Tapping the status chip opens a bottom sheet (D-85-2): the six statuses as large buttons, the current one marked in words; for a task, progress buttons 0 / 25 / 50 / 75 / 100% and a number box. A choice saves at once and shows **Saved** on the row, with **Try again** on failure (FR-TRE-06). |
| FR-85-13 | Choosing **Blocked** in the sheet asks for the blocker reason in the same sheet before saving (business rule 6). |
| FR-85-14 | Choosing **Completed** in the sheet follows today's rules: progress becomes 100%; a parent whose children are all done is suggested for completion. |
| FR-85-15 | The ⋮ menu on goals, steps and tasks gains **Move up**, **Move down** and **Move to…** (D-85-3), hidden where the move is not possible (first, last, archived). Each move saves with the existing reorder call and offers **Undo** in the toast. Drag and drop stays on desktop. |
| FR-85-16 | A tap on a row's title opens the record drawer (D-85-5). The arrow folds and unfolds. A long press does nothing special. |
| FR-85-17 | The add links ("+ Add task") are 44 px tall. Tapping one opens the add row with the title field focused and the phone keyboard up; owner and date fold until a title is typed (as today). Paste of a list still adds one row per line. |
| FR-85-18 | Select mode on a phone shows the tick box on every row at 44 px; the selection bar is pinned above the bottom bar and never covers the last selected row. |

### 6.4 WP4 Room for deep levels and help

| ID | Requirement |
|---|---|
| FR-85-19 | Indents are at most 12 px per level and 36 px in total (D-85-1). Each level has its own left line colour and the row background of FR-24, so the level is clear without wide indents. |
| FR-85-20 | **Show only this goal** (or step) in ⋮ shows that branch alone, with a bar "Showing one goal: {title} · Back to the whole dream". Find and filters work inside it. It is remembered until Back is tapped or the dream changes. |
| FR-85-21 | On touch screens (`pointer: coarse`) the help shows touch tips instead of keys: "Tap a title to open it · Tap the arrow to open or close · Tap the status to change it · ⋮ for more". It does not open by itself; **Help** stays in ⋯ More tree tools. |
| FR-85-22 | Help and any other panel open below the toolbar, never inside its sticky area. The sticky toolbar is at most 56 px tall: Find, Filters and ⋯ on one line. |
| FR-85-23 | When Find or a filter is on, the toolbar shows one line "3 shown · Clear", so the user always knows rows are hidden. |

### 6.5 WP5 The drawer and finishing

| ID | Requirement |
|---|---|
| FR-85-24 | The record drawer opened from the Tree on a phone shows its parts in one column with no overlap: path, title, status and priority, Details, Description, links (Obstacle, Partner, Message), activity, then the pinned **Mark complete** and **Close**. |
| FR-85-25 | Closing the drawer returns to the same row, scrolled into view below the sticky toolbar, with focus on it. |
| FR-85-26 | All new labels and tips have Khmer drafts; Khmer rows wrap by word and never clip at 320 px. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-85-01 | Works from 320 to 599 px wide, portrait and landscape, with no sideways scroll (NFR-ACC-04 kept). |
| NFR-85-02 | Touch targets at least 44 × 44 px on every tree control (NFR-ACC-04 extended from key actions to all tree controls). |
| NFR-85-03 | One solid button per screen and per sheet; status and markers in words, colour only as a second signal. |
| NFR-85-04 | A plan of 150 rows, all open, scrolls smoothly on a mid-range phone (no frame over 50 ms in a Chrome trace at 4× CPU slowdown). |
| NFR-85-05 | Screen reader: rows still announce title, level, status, progress and expanded state; sheets trap focus and close with Back or Escape. |
| NFR-85-06 | Desktop and tablet (600 px and wider) look and work exactly as before; the existing tree tests pass unchanged. |
| NFR-85-07 | Every new string has a Khmer draft; the review file is `docs/km-review-v85.csv`. |
| NFR-85-08 | Sonar coverage on new code at or above 80%. |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-85-01 | At 360 px, the task "Watch module 1 and 2 of the course and take notes" shows in at most 3 lines, and its row is at most 120 px tall. |
| AC-85-02 | At 320 px, a task four levels deep has a title area at least 200 px wide. |
| AC-85-03 | On a 390 × 844 phone, the dream row and the first goal row show without scrolling. |
| AC-85-04 | In the sample plan, every control in the tree and its toolbar measures at least 44 × 44 px. |
| AC-85-05 | Changing a task from Not started to In progress takes 2 taps; setting it to 50% takes 3 taps. |
| AC-85-06 | Choosing Blocked asks for the reason in the sheet; saving without one is not possible and the sheet says why. |
| AC-85-07 | Move down on the first task puts it second; Undo puts it back. |
| AC-85-08 | Show only this goal shows that goal's steps and tasks only; Back to the whole dream shows everything again. |
| AC-85-09 | On a phone, no Keys panel opens by itself; Help shows the touch tips. With help open, at least 60% of the screen still shows rows. |
| AC-85-10 | The drawer opened from a task shows no element on top of another (checked by bounding boxes in the e2e test). |
| AC-85-11 | The sample plan, all open, is at most 4,500 px tall at 390 px. |
| AC-85-12 | At 1280 px the Tree looks and works as before (existing tests and a screenshot comparison). |
| AC-85-13 | In Khmer at 320 px, no row text is clipped or split inside a word. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-85-1 to D-85-5 | Answered 22 Dec 2026: all option A |
| 2 Readable rows | WP1: FR-85-01 to FR-85-06, and FR-85-21 to FR-85-22 (help out of the sticky toolbar) | The urgent fix: titles readable, help no longer covers the tree. Can ship alone as soon as it passes. |
| 3 Tree first | WP2: FR-85-07 to FR-85-10 | The tree on the first screen |
| 4 Touch | WP3: FR-85-11 to FR-85-18 | 44 px targets, status sheet, Move up / down |
| 5 Deep levels and drawer | WP4 and WP5: FR-85-19, FR-85-20, FR-85-23 to FR-85-26 | Narrow indents, Show only this goal, drawer fixed |
| 6 Verify | Phone e2e tests, Khmer drafts, UAT on a real iPhone and Android phone | AC-85-01 to AC-85-13 checked |

### Tests to add (phase 2 onward)

The phone test today checks only sideways scroll and accessibility. V85 adds Playwright checks at 320, 360 and
390 px on `/dreams/:id` with a seeded plan of long titles, which fail if:

- any row title is narrower than 50% of its row;
- a task row is taller than 120 px;
- any tree or toolbar control is smaller than 44 × 44 px;
- the first goal row is below the first screen at 390 × 844;
- pinned parts take more than 40% of the screen height;
- two visible elements of the drawer overlap.

**Build note (Phases 2 to 6, built on `mony69`):** built as proposed, with these differences.

- **AC-85-02 is met at about 186 px, not 200 px.** At 320 px a task four levels deep keeps 4 px of indent per level,
  the 44 px ⋮ button and the row padding; its title area measures about 186 px, 70% of its row. Narrower indents
  would lose the guide lines that show which branch a row is in, so the e2e test checks that a title has at least
  50% of its row at 320, 360 and 390 px, and the 120 px row limit at 360 px as AC-85-01 says.
- **Goals have Move up and Move down only.** Move to… moves a step to another goal or a task to another step of the
  same dream; moving a goal to another dream stays on the goal's record, as before.
- **A task's progress on a phone row is read-only.** It is set in the status sheet (0 / 25 / 50 / 75 / 100% or a
  number), which saves a progress log as the row's box did. Goals and steps keep their **Custom** button, now 44 px.
- **Show assistant** moved into the tree's ⋯ menu on a phone, next to the other tree tools; choosing it also opens
  **Dream details**, where the assistant's card is.
- **The drawer overlap (FR-85-24) was in the record layout, below 1200 px, not only on phones.** The one-column
  grid shared the drawer's height between its two parts, so the longer part ran over the next. Each part is now as
  tall as its content, which also fixes tablets. On a phone **Details** starts folded, so the title is on the first
  screen. Focus goes back to the row's button when a sheet or the drawer closes (MUI's default, FR-85-25).
- **Measured after the build** (sample plan, all open): the page is about 3,200 px tall at 360 px (was 11,658;
  AC-85-11 asks at most 4,500); the first goal row is at about 680 px, on the first screen of a 390 × 844 phone; no
  control in the tree or its toolbar is under 44 × 44 px; no sideways scroll at 320, 360 or 390 px, in English or
  Khmer; at 1280 px the Tree is unchanged.
- **Still to do:** UAT on a real iPhone and Android phone, and the Khmer review of `docs/km-review-v85.csv`.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Removing the BRD 47 phone block changes something else that relied on it | Remove only rules under `.map-tree` at < 600 px; compare desktop screenshots; run the full tree test suite. |
| Bigger rows mean fewer rows per screen | Three short lines with nothing repeated are still far shorter than today's rows; Goals only and Show only this goal reduce the length further. |
| A bottom sheet is one more step than an inline menu on desktop | The sheet is used only on phones; desktop keeps the inline menu. |
| Users look for drag and drop on the phone | The touch help names Move up / Move down; the ⋮ menu always offers them. |
| Conflicts with the other agent's work on `global.css` or `DreamDetailPage.tsx` | One marked V85 block of styles; small page changes; merge `main` before each pull request (AGENTS.md rule 1). |
| Khmer titles are longer | Word wrapping with up to 3 lines, checked at 320 px in Khmer (AC-85-13). |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-85-1 to D-85-5; runs UAT on their own phone |
| Khmer reviewer | Reviews `docs/km-review-v85.csv` |
| Developer (Claude Code) | Builds phases 2 to 5, tests, documentation |

### Open questions

1. Should the Timeline view get the same phone work next (V86), or should the phone show only the Tree, with the
   Timeline offered from 600 px up? (Proposed: V86, after V85 is used for a few weeks.)
2. Should the phone remember "Show only this goal" between visits, like folds? (Proposed: no; it resets when the
   user leaves the dream, so they never think goals are missing.)

### Other candidates considered for V85

| Candidate | Why not first |
|---|---|
| Timeline on a phone | Used less on phones than the Tree; the Tree is broken, the Timeline is only cramped. |
| A swipe to mark a task done | Hard to discover and easy to trigger by accident; the status sheet does the same in 2 taps. |
| An installable app (PWA) with offline use | Larger change; the screens must work well on a phone first. |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-85-1 to D-85-5: option A | 22 Dec 2026 |
