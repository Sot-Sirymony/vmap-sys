# Business Requirements Document

> **Document note:** BRD **V86.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V85.0.0. Everything in those documents stays in force unless a requirement below changes it. It takes the
> phone work of V85 (the Vision Map Tree) to the six pages used most on a phone: **Today**, **Tasks**, **Steps**,
> **Goals**, **Obstacles** and **Build my plan**. Desktop and tablet layouts do not change. It does not remove a
> feature, a rule, a field or any data.
>
> **Source:** the product owner's choice of 23 Dec 2026, "V86 phone pages", after the review of what to improve next.
>
> **Checked against** `main` at `9650ca74`, in a real browser (Chromium, Android phone at 360 × 740 with touch), with
> the V85 sample plan (1 dream, 3 goals, 5 steps, 8 tasks, 3 tasks on today's Focus). Files read:
> `pages/TodayPage.tsx` (579 lines), `pages/TasksBoardPage.tsx` (1,256), `pages/StepsPage.tsx` (902),
> `pages/GoalsPage.tsx` (909), `pages/ObstaclesPage.tsx` (665), `pages/BuildMyPlanPage.tsx` and
> `components/plan-builder/*`, `components/common/DataTable.tsx` (492; the phone cards),
> `components/common/usePointerReorder.tsx`, and the V85 parts to reuse: `components/common/BottomSheet.tsx`,
> `components/vision-map/tree/PhoneControls.tsx`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v86.0.0 · **Status:** Built and verified on `mony69` (phases 2 to 6); awaiting UAT on a real phone and the Khmer review
> (all option A, 23 Dec 2026); ready to build · **Date:** 23 Dec 2026

---

## 1. Executive Summary

V85 made the Tree easy to use on a phone. Every other page still uses its desktop parts, only squeezed: nothing
scrolls sideways, but most controls are too small for a finger and the work starts below the first screen.

- **Too small to tap.** At 360 px, **119 of 126 controls** on Tasks, Steps and Goals are under the 44 × 44 px that
  DESIGN.md and NFR-ACC-04 ask for. Task ⋮ is 36 px, step and goal ⋮ are 26 px, the summary chips are 20 to 24 px
  tall, the view switch is 39 px.
- **The work starts below the first screen.** On **Tasks** the first task card starts at 746 px, under the bottom
  bar: before it come the page title and subtitle, a full-width **Create task** button, **Today's top 3**, six summary
  chips, Filters, Quick add and the view tabs. On **Today**, **Focus** starts at 944 px, after the weekly review and
  Daily Log cards.
- **Rows repeat themselves.** A Focus row on Today names its dream twice ("Task T-002 · Become a strong AI-assisted
  public health researcher" and "For Become a strong AI-assisted public health researcher: To help my country make
  better health decisions"), so one task takes about 190 px.
- **Desktop-sized choices.** The status on a task card is a desktop menu; the order changes only by holding a 32 px
  handle and dragging, which fights with scrolling.
- **The floating assistant button covers content.** On Obstacles and Build my plan the 56 px round button sits on
  top of card text (FR-78-07 asked to keep it clear).

The good news: four of the six pages (Tasks, Steps, Goals, Obstacles) draw their phone cards with one shared part,
`DataTable`'s `mobileCard`, and V85 already built the bottom sheet, the status and progress sheet and Move up /
Move down. V86 is mostly **reuse**:

1. **One phone card** for tasks, steps, goals and obstacles: title first on the full width, a status chip that opens
   the V85 status sheet, a 44 px ⋮ with Move up / Move down, small text for the rest.
2. **Work first**: a compact header on each page, so the first card or Focus item is on the first screen.
3. **Today made short**: Focus first; the review and Daily Log reminders fold into one line; rows say each thing
   once.
4. **Nothing in the way**: the floating assistant button docks in the header on a phone; every control is at least
   44 × 44 px.
5. **The same phone checks as V85** on all six pages.

## 2. Project Background

### Current state (measured 23 Dec 2026, 360 × 740, sample plan)

| Page | Controls under 44 × 44 px | Where the work starts | Page height | Notes |
|---|---|---|---|---|
| Today (`/today`) | 41 of 61 | Focus heading at 944 px | 3,044 px | Summary "2 to do · 1 late · 0 done · 2 stuck" links are 20 px tall; each Focus row about 190 px |
| Tasks (`/tasks`) | 50 of 51 | first card at 746 px | 2,469 px | ⋮ 36 px, drag handle 32 px wide, chips 24 px, cards about 197 px |
| Steps (`/steps`) | 44 of 47 | first card at 561 px | 2,631 px | ⋮ 26 px, area link 18 px, "Add a backup path" 24 px |
| Goals (`/goals`) | 25 of 28 | first card at 517 px | 1,794 px | ⋮ 26 px, % box 29 px, blocker link 20 px |
| Obstacles (`/obstacles`) | 12 of 16 | list under quick add, a hint card, search and Filters | 1,119 px | assistant button over the list's Help link |
| Build my plan (`/dreams/:id/build`) | 18 of 23 | stage card at about 480 px | 1,568 px | stage dots 36 px; Back / Next bar pinned; assistant button over the stage text |
| All six | — | — | — | no sideways scroll (keep) |

The visible part of the screen at 360 × 740 is about 610 px: 65 px header and 65 px bottom bar are pinned.

| Area | What it does today |
|---|---|
| Phone cards (`DataTable.tsx`, below 600 px) | Lists become cards. A page can pass `mobileCard` for its own card body. With reorder on, each card has a ⠿ handle (`usePointerReorder`) and a hint "Hold ⠿ on a card and drag it up or down to change its order." |
| Task card (Tasks) | Title, number and path, owner and due date, progress bar, priority badge, status menu, ⋮. |
| Step and goal cards | Title, area link, dream link, Complex / backup badges, ⋮; goals also a % box. |
| Page heads (Tasks, Steps, Goals) | Title, subtitle, one solid **Create …** button on the full width, summary chips, Filters (folded), Quick add, view tabs (Board / List / This week's plan). Tasks also shows **Today's top 3**. |
| Today | Date, a "…" menu, the summary line, **Tomorrow**, weekly review reminder, Daily Log card, then Your day, Focus, Stuck, In progress and This week. |
| Build my plan | Title, dream, breadcrumb, an "AI suggestions are off" note, seven stage dots, stage name, the stage card, a pinned Back / Next bar. |
| Assistant button | Round, 56 px, fixed above the bottom bar on most pages. |

### Strengths (keep)

1. No page scrolls sideways at 320 to 430 px.
2. Lists already turn into cards on a phone, through one shared part.
3. One solid button per page (V78), status and late in words.
4. Quick add on Tasks, Steps, Goals and Obstacles; reorder works by touch through the handle.
5. The V85 parts (bottom sheet, status sheet, Move up / Move down) are built, tested and in Khmer.

### Gaps (change)

1. Most controls are smaller than a finger.
2. Page heads push the work below the first screen.
3. Rows repeat the dream and its "why".
4. The status is a desktop menu; reordering needs a careful drag.
5. The floating assistant button covers text.
6. No phone test checks these pages beyond sideways scroll and accessibility.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-86-1 | Easy to tap | Every control in the main area of the six pages is at least 44 × 44 px (plain links inside a sentence excepted, as WCAG 2.5.8 allows). |
| BO-86-2 | Work first | At 360 × 740, the first task, step, goal or obstacle card, and Today's first Focus item, start within the first screen (top above 610 px). |
| BO-86-3 | Short rows | A task card or a Focus row with a 9-word title is at most 140 px tall at 360 px. |
| BO-86-4 | Fast check-in | From Today or Tasks: change a task's status in 2 taps, set progress in 3, mark it done in 1 (the Focus tick box) or 2. |
| BO-86-5 | Nothing covers content | No pinned or floating part overlaps a card, a link or a button at any scroll position. |
| BO-86-6 | Same on every page | The six pages use the same phone card, status sheet and ⋮ actions. |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**
- Below 600 px: Today, Tasks (all three views), Steps, Goals, Obstacles, Build my plan (all seven stages).
- The shared phone card in `DataTable` and the pages' `mobileCard` bodies.
- The floating assistant button on phones.
- Khmer drafts, the user guide, the changelog and phone tests for all of the above.

**Out of scope**
- 600 px and wider, except fixes that shared styles force.
- Pages not named above (Dashboard, Partners, Communication, Reviews, Insights, Timeline). Measured at 360 px
  they have fewer small controls; they can follow in a later BRD with the same parts.
- New data, fields or API endpoints.
- An installable app or offline use.

### Project Deliverables

1. Decisions D-86-1 to D-86-5 answered.
2. The shared phone card with the status chip, the status sheet and a 44 px ⋮ with Move up / Move down.
3. Compact page heads on Tasks, Steps, Goals and Obstacles.
4. Today with Focus first and shorter rows.
5. Build my plan: 44 px stage dots and nothing covering the stage.
6. The assistant button docked on phones.
7. Phone e2e checks at 320, 360 and 390 px on all six pages; Khmer drafts (`docs/km-review-v86.csv`); user guide;
   changelog.

## 5. Assumptions & Constraints

### Assumptions
- On a phone people check and update: what is due, what is stuck, mark done, change a status, add a quick task.
  Planning a whole dream still happens mostly at a desk.
- The V85 status sheet and Move actions work well for these pages too; UAT of V85 may still change them, and V86
  takes the change.

### Constraints
- DESIGN.md: one solid button per screen, status in words, controls at least 44 px, text sizes from the seven tokens,
  inputs at 16 px, no emoji.
- Khmer wraps by word and never clips at 320 px.
- `DataTable.tsx`, `global.css`, `TasksBoardPage.tsx` and `TodayPage.tsx` are shared with the other agent's branch:
  keep the phone styles in **one** block marked "V86 phone pages" and keep page changes small (AGENTS.md rule 4).
- Keyboard and screen reader use stays as it is; desktop drag and drop stays.
- Coverage minimums are not lowered; Sonar new-code coverage at least 80%.

### 5.3 Decisions for the product owner

| ID | Question | Options | Answer (23 Dec 2026) |
|---|---|---|---|
| D-86-1 | How is a card's status changed on a phone? | **A.** The same as the Tree: a status chip that opens the V85 status sheet (statuses, task progress, Blocked asks why). **B.** Keep the menu on the card, made 44 px tall. | **A** (recommended) |
| D-86-2 | How is the order changed on a phone card? | **A.** **Move up** / **Move down** in ⋮ with Undo, as in the Tree; the ⠿ handle stays for people who like to drag, made 44 px wide. **B.** Only the ⠿ handle, made 44 px wide. | **A** (recommended) |
| D-86-3 | What comes first on Today on a phone? | **A.** The summary line, then **Focus**; the weekly review and Daily Log reminders become one folded line "2 reminders" under Focus. **B.** Keep today's order and only make the cards shorter. | **A** (recommended) |
| D-86-4 | How compact are the list page heads (Tasks, Steps, Goals, Obstacles)? | **A.** Title only (subtitle hidden); the solid **Create …** button becomes a 44 px **+** next to the title, keeping its label for screen readers; the summary chips become one line of 44 px filter chips that scrolls sideways inside itself; **Today's top 3** shows only on Today. **B.** Hide only the subtitle and **Today's top 3**. | **A** (recommended) |
| D-86-5 | Where does the assistant button go on a phone? | **A.** Docked in the page header as a 44 px icon button (FR-78-07's second option), so it never covers content. **B.** Keep it floating and reserve 72 px at the foot of every page. | **A** (recommended) |

The product owner chose **A** for all five on 23 Dec 2026.

## 6. Functional Requirements

All requirements apply below 600 px wide unless they say otherwise.

### 6.1 WP1 One phone card (Tasks, Steps, Goals, Obstacles)

| ID | Requirement |
|---|---|
| FR-86-01 | `DataTable`'s phone card has one layout: **line 1** title on the full width (wraps by word, at most 3 lines) and a 44 × 44 px ⋮; **line 2** the status chip and, for tasks and goals, the progress bar with the % in words; **line 3** small text, only what helps: owner · due date in words · Late / Blocked / High priority as word markers. |
| FR-86-02 | The path (goal › step) shows as one line of small text, cut with "…"; the area and dream links on step and goal cards move into it. The code (T-002) and badges move to the record. |
| FR-86-03 | The status chip opens the V85 status sheet (D-86-1): statuses as large buttons; for a task, progress 0 / 25 / 50 / 75 / 100% and a number box; **Blocked** asks for the reason first. A choice saves at once, with **Saved** or **Try again** on the card. |
| FR-86-04 | ⋮ on a card gains **Move up** and **Move down** with Undo where the list has an order (D-86-2), hidden where the move is not possible. The ⠿ handle, when shown, is 44 px wide and its hint says "or use ⋮ › Move up". |
| FR-86-05 | A tap on a card's title opens its record (as in the Tree). |
| FR-86-06 | Obstacle cards use the same card: title, the step or task it blocks as the path, status and severity in words, helpers as small text; ⋮ holds **Get help** and the record's actions. |

### 6.2 WP2 Work first (page heads)

| ID | Requirement |
|---|---|
| FR-86-07 | On Tasks, Steps, Goals and Obstacles the head is the title and a 44 px **+ Create …** icon button (D-86-4); the subtitle is hidden on phones. **Create …** stays the page's one primary action. |
| FR-86-08 | The summary chips (for example "8 tasks · 2 overdue · 3 blocked") become one line of 44 px filter chips that scrolls sideways inside itself, never the page. |
| FR-86-09 | **Today's top 3** is shown on Today and hidden on Tasks on a phone. |
| FR-86-10 | Filters, Quick add and the view tabs keep their order and become 44 px tall; Quick add's **Add** is 44 px. |
| FR-86-11 | The first card starts above 610 px at 360 × 740 on all four pages. |

### 6.3 WP3 Today made short

| ID | Requirement |
|---|---|
| FR-86-12 | Today's order on a phone: date, the summary line, **Focus**, **Stuck**, **In progress**, then the rest (D-86-3). The weekly review reminder and the Daily Log card fold into one line "2 reminders" under Focus that opens them in place. |
| FR-86-13 | The summary parts ("2 to do · 1 late · 0 done · 2 stuck") are 44 px tall buttons that jump to their list. |
| FR-86-14 | A Focus, Stuck or In progress row says each thing once: tick box (44 px), title, then one line "Due today · 6 days late · Medium" as words. The dream and its "why" show once as a heading over the rows of that dream, not on every row. |
| FR-86-15 | The row's status chip and ⋮ work as on the cards (FR-86-03, FR-86-04); **Get help**, **Break into smaller tasks** and **Unblock** are in ⋮ on a phone instead of three buttons under the row. |

### 6.4 WP4 Build my plan and nothing in the way

| ID | Requirement |
|---|---|
| FR-86-16 | The seven stage dots of Build my plan are 44 × 44 px; at 320 px they may scroll sideways inside their own line. The stage name and state stay in words under them. |
| FR-86-17 | The breadcrumb and the "AI suggestions are off" note fold on a phone: the breadcrumb becomes one line "‹ All dreams"; the note shows once per visit as one line with **Why?**. |
| FR-86-18 | The pinned **Back** / **Next** bar keeps 44 px buttons and the stage card's last line clears it. |
| FR-86-19 | The assistant button docks in the page header as a 44 px icon button on every page below 600 px (D-86-5); it opens the assistant as today. It never covers content. |
| FR-86-20 | Every control in the main area of the six pages is at least 44 × 44 px, at least 8 px from its neighbour. Plain links inside a sentence are excepted. |

### 6.5 WP5 Finishing

| ID | Requirement |
|---|---|
| FR-86-21 | All new labels and tips have Khmer drafts; Khmer text wraps by word and never clips at 320 px. |
| FR-86-22 | The user guide has a "VMS on a phone" section that covers the six pages and the Tree (V85). |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-86-01 | 320 to 599 px, portrait and landscape, no sideways page scroll. |
| NFR-86-02 | Touch targets at least 44 × 44 px on every control in the main area of the six pages. |
| NFR-86-03 | One solid button per screen and per sheet; status and markers in words. |
| NFR-86-04 | Screen readers: cards announce title, status, progress and due date; sheets trap focus and close with Back or Escape; the docked assistant button keeps its name. |
| NFR-86-05 | 600 px and wider look and work exactly as before; existing page tests pass unchanged. |
| NFR-86-06 | A list of 100 tasks scrolls smoothly on a mid-range phone (no frame over 50 ms at 4× CPU slowdown). |
| NFR-86-07 | Every new string has a Khmer draft; the review file is `docs/km-review-v86.csv`. |
| NFR-86-08 | Sonar coverage on new code at least 80%. |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-86-01 | At 360 × 740, the first card on Tasks, Steps, Goals and Obstacles and the first Focus item on Today start above 610 px. |
| AC-86-02 | At 320, 360 and 390 px, no control in the main area of the six pages is under 44 × 44 px (sentence links excepted). |
| AC-86-03 | At 360 px, the task card "Practise with five sample papers" and its Focus row on Today are each at most 140 px tall. |
| AC-86-04 | From Tasks, changing a task from Not started to In progress takes 2 taps; setting 50% takes 3; Blocked asks for the reason. |
| AC-86-05 | Move down on the first task of a step puts it second; Undo puts it back. |
| AC-86-06 | On Today, a Focus row names its dream once (in the group heading), not on the row. |
| AC-86-07 | No pinned or floating part overlaps a card, link or button on any of the six pages, at the top and at the end of each page (checked by bounding boxes). |
| AC-86-08 | Build my plan's seven stage dots are each 44 × 44 px and the stage text is never covered. |
| AC-86-09 | At 1280 px all six pages look and work as before (existing tests and screenshots). |
| AC-86-10 | In Khmer at 320 px no text on the six pages is clipped or split inside a word. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-86-1 to D-86-5 | Answered 23 Dec 2026: all option A |
| 2 One phone card | WP1: FR-86-01 to FR-86-06 | Tasks, Steps, Goals, Obstacles readable and easy to tap |
| 3 Work first | WP2: FR-86-07 to FR-86-11, and FR-86-19 (assistant docked) | The first card on the first screen |
| 4 Today | WP3: FR-86-12 to FR-86-15 | Focus first, short rows |
| 5 Build my plan and the rest | WP4: FR-86-16 to FR-86-18, FR-86-20 | 44 px everywhere, nothing covered |
| 6 Verify | WP5, phone e2e tests, UAT on a real phone | AC-86-01 to AC-86-10 checked |

### Tests to add

Extend `e2e/phoneTreeV85.e2e.ts`'s checks to a new `e2e/phonePagesV86.e2e.ts` at 320, 360 and 390 px on the six
pages, failing if:

- a control in the main area is under 44 × 44 px;
- the first card or Focus item starts below 610 px at 360 × 740;
- a task card or Focus row with a 9-word title is taller than 140 px;
- a pinned or floating part overlaps a card, link or button;
- the page scrolls sideways.

**Build note (Phases 2 to 6, built on `mony69`):** built as proposed, with these differences.

- **Measured at 360 × 740 after the build.** Controls under 44 px: 190 across the six pages before, none after. The
  first card starts at 462 px (Tasks), 460 (Steps), 404 (Goals) and 579 (Obstacles); Today's Focus starts at 382 px
  instead of 944. Today is 2,101 px tall instead of 3,044. Task cards are 126 to 161 px; a card with a nine-word
  title and no blocker is under 140 px, which the e2e test checks. A card that also shows a blocker reason or a
  Streamline note is taller by that line.
- **Today's rows show the status in words, not as a chip (FR-86-15).** Today changes status through its own actions
  (the tick, Start, I'm blocked, Unblock), which keep Today's rules (Focus, the Blocked obstacle, Get help). A status
  chip there would offer statuses Today cannot set. The row's ⋯ sheet holds those actions and, on a phone, Get help,
  Break into smaller tasks, Unblock and Follow up.
- **The stage dots are 2 px apart, not 8 px (FR-86-20).** Seven 44 px dots with 8 px gaps need 356 px. With 2 px gaps
  they fit on one line at 360 px; the round dots still leave space between their edges. At 320 px the line scrolls
  inside itself, as FR-86-16 allows.
- **Obstacles' "Add with details" became the + (FR-86-07).** On a phone the + beside the title opens the full form;
  the quick add's **Add** stays the one solid button (NFR-80-01). On wider screens it is still a secondary button.
  The table's **Columns** picker is hidden on a phone, where it changed nothing.
- **A step card no longer has an "Add a backup path" button.** It made every step card 44 px taller; **Backup path and
  week** is in the card's ⋮.
- **The notices on Obstacles say less on a phone.** "2 blocked tasks have no obstacle yet." and "1 blocker is not on a
  step yet." keep their buttons; the second sentence shows on wider screens.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Changing the shared `DataTable` card affects other pages that use it | Apply the new layout only where a page passes the V86 phone card; check every `DataTable` page at 360 px; run all page tests. |
| Folding Today's reminders hides the weekly review | The folded line says how many reminders there are and names the weekly review when it is due; one tap opens it. |
| Users miss the full-width **Create task** button | The **+** keeps the label for screen readers and shows a tooltip; it stays the page's one primary action, in the same place on every list page. |
| Conflicts with the other agent's branch in shared files | One marked V86 style block; small page changes; merge `main` before every pull request (AGENTS.md rule 1). |
| V85 UAT changes the status sheet | V86 reuses the V85 component, so a change there reaches every page at once. |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-86-1 to D-86-5; UAT on their own phone |
| Khmer reviewer | Reviews `docs/km-review-v86.csv` |
| Developer (Claude Code) | Builds phases 2 to 6, tests and documentation |

### Open questions

1. Should the Tasks **Board** view (columns by status) be offered on a phone at all, or should the phone open
   **List** and keep Board for 600 px and up? (Proposed: keep Board, one column at a time with the status as tabs,
   in a later BRD; V86 makes List the phone default.)
2. Should the remaining pages (Dashboard, Partners, Communication, Reviews, Insights, Timeline) follow in V87 with
   the same parts? (Proposed: yes, after V86 has been used for a few weeks.)

### Other candidates considered for V86

| Candidate | Why not now |
|---|---|
| Reviewing Khmer inside the app | Valuable (11 of 3,270 drafts reviewed), but the product owner chose phone pages first. Proposed as the next BRD. |
| An in-app UAT checklist per release | Helps the team more than users; after the two above. |
| Swipe to mark done | Hard to discover and easy to trigger by accident; the Focus tick box already does it in 1 tap. |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-86-1 to D-86-5: option A | 23 Dec 2026 |
