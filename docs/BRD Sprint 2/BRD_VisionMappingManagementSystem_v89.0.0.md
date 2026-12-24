# Business Requirements Document

> **Document note:** BRD **V89.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V88.0.0. Everything in those documents stays in force unless a requirement below changes it. It takes the
> phone work of V85 (Tree) and V86 (Today, Tasks, Steps, Goals, Obstacles, Build my plan) to the **Dashboard** (`/`):
> a short header, the work first, numbers that fit, finger-sized controls, a page about half as long, and a real
> tablet layout. The desktop layout from 900 px up does not change, apart from D-89-1. It does not remove a feature, a
> figure, a rule, a field or any data.
>
> **Source:** the product owner's request of 23 Dec 2026: "improve the dashboard page, it is not responsive to mobile
> screen sizes properly, and improve other cases by your recommendations".
>
> **Checked against** `main` at `c2f51c3d`, **in a real browser** (Chrome via Playwright, the production build), with
> the backend on its in-memory test database, at 320 × 740, 360 × 740, 390 × 740, 768 × 900 and 1,024 × 900, default
> style, light mode. Sample plan: the V86 seed account (1 area, 1 dream, 1 goal, 1 step, 1 task, 1 partner, 1 obstacle,
> 1 review, 1 gratitude entry) plus 5 tasks (one 22 days late, one in progress) and a second area, "Health and family
> wellbeing". Files read: `pages/DashboardPage.tsx` (637 lines), `components/dashboard/*` (KpiCard, NextUpList,
> ProgressRing, MobileCollapse, InsightTabs, StreamlineCard, GratitudeCard, EnergyBudgetCard, ProgressMetricsCard),
> `components/growth/GrowthDashboardPanel.tsx`, `components/common/ReminderSettingsCard.tsx`, `pages/PageSection.tsx`,
> and the V85/V86 parts to reuse (`BottomSheet.tsx`, the V86 compact page head).
>
> **Document ID:** BRD_VisionMappingManagementSystem_v89.0.0 · **Status:** Built, awaiting UAT and a Khmer
> review; decisions D-89-1 to D-89-6 taken as recommended (option A) · **Date:** 23 Dec 2026

---

## 1. Executive Summary

The Dashboard does not scroll sideways and passes the automatic accessibility checks, but on a phone it is a desktop
page squeezed into a narrow column. The visible part of a 360 × 740 screen is about **610 px** (the top bar and the
bottom bar are 65 px each). What a person sees:

- **The header fills the first screen.** Greeting, date, the Vision Area and Period menus stacked, then **New Task**
  and **Start next task** on the full width: **349 px** of header. **Next up** starts at 452 px, so only **one task**
  shows above the bottom bar.
- **The tick circles are ovals.** The Next up "mark as done" circle is drawn 20 px wide but stretched to 44 px tall by
  the phone rule for buttons, so it looks like an egg and is only 20 px wide to tap.
- **Three numbers in three tiny cards.** Due, Overdue and Blocked sit side by side at **89 to 113 px** wide: labels
  wrap ("Overdue / Tasks"), "All clear" breaks over two lines and each card is **196 to 212 px** tall to show one number.
- **A very long page.** **6,193 px** at 360 px (about 10 screens), **6,716 px** at 320 px. The **Insights** zone alone is
  3,274 px. The **Reminders** card is a full settings form of about **1,100 px** (six switches, three menus, an email
  field), and it is also on Account settings.
- **Squeezed sections.** The Growth panel has no card around it and its label and value columns crush each other
  ("Planned steps done %" / "Not measured yet, target 70"). The Streamline heading is pushed into a narrow column and
  its caption takes four lines. Vision area names are cut ("Health and family well…") even with room to spare.
- **Too small to tap.** **21 of 48** controls are under 44 × 44 px on a phone; **39 of 48** on a 768 px tablet,
  where the page has the phone's bottom bar but the desktop's control sizes. The "%" in the progress ring is 9 px.
- **Tablets get the phone layout, stretched.** At 768 px every card is full width in one column; the progress ring
  sits alone in a 252 px tall card.

V89 fixes these with six work packages, mostly by reusing V85 and V86 parts:

1. **A compact header** (WP1): greeting and date, a **Filters** button that opens the V85 bottom sheet, **New task**
   as a + button. Next up starts on the first screen with at least three tasks visible.
2. **Today made to fit** (WP2): 44 px round tick targets; **Start next task** inside Next up; one summary card with the
   overall progress and the three numbers on one line each.
3. **A shorter page** (WP3): the Reminders card becomes one line with a link; Growth, Energy, Gratitude, Objectives
   and Streamline fold behind one-line summaries on a phone. Target: under **3,000 px** at 360 px.
4. **Sections that fit a phone** (WP4): label above value in the Growth panel, a readable chart, full area names,
   Streamline and Gratitude cards that wrap properly.
5. **A real tablet layout** (WP5): two columns from 600 px and touch-sized controls on touch screens.
6. **The same checks as V86** (WP6) at 320, 360, 390, 768 and 1,024 px.

## 2. Project Background

### Current state (measured 23 Dec 2026, sample plan above)

| Width | Page height | Header height | Next up starts at | Controls under 44 px | Due / Overdue / Blocked cards | Sideways scroll | Accessibility (axe) |
|---|---|---|---|---|---|---|---|
| 320 px | 6,716 px | 349 px | 452 px | 21 of 48 | 89 × 212 px each | none | 0 violations |
| 360 px | 6,193 px | 349 px | 452 px | 21 of 48 | 103 × 196 px each | none | 0 violations |
| 390 px | 5,973 px | 269 px | 372 px | 21 of 48 | 113 × 196 px each | none | 0 violations |
| 768 px | 5,652 px | 141 px | 254 px | 39 of 48 | 232 × 127 px each | none | 0 violations |
| 1,024 px | 4,807 px | 64 px | 173 px | 39 of 48 (mouse: fine) | 293 × 127 px each | none | 0 violations |

Where the height goes at 360 px:

| Part | Height | Notes |
|---|---|---|
| Header (greeting, date, two menus, two buttons) | 349 px | Menus 170 px wide, stacked; both buttons full width |
| Today zone | 1,023 px | Next up 663 px (5 tasks, 3 of them over 3 lines); progress card 106 px; three number cards 196 px |
| Growth panel | 924 px | No card; three management groups, routine line, a 12-week line chart |
| Plan health | 380 px | Vision Area progress; "Goals and tasks by status" already folded (BRD 25 §10) |
| Insights | 3,274 px | Insights tabs 367 px, progress trend (folded), Energy, Gratitude, Your objectives, Streamline 298 px, Reminders about 1,100 px |

Controls under 44 px on a phone (360 px): the tick circles (20 × 44, five), **View all tasks** (82 × 20), the three
Growth group links (18 px tall), the obstacle link (24 px), **Convert** (59 × 22), the **Money** chip (49 × 22), the
gratitude **Remove** (24 × 24), **All reviews** (66 × 20), a 26 × 28 **Open** button, and six reminder switches
(114 × 38).

### Strengths (keep)

- No sideways scroll at any width; no axe violations.
- The order of zones (Today, Plan health, Insights; BRD 25, V78).
- One primary button (FR-78-08).
- `MobileCollapse` already folds "Goals and tasks by status" and the progress trend on a phone.
- Every number links to the list it counts, with the vision-area scope.

### Gaps (change)

| ID | Gap | Effect |
|---|---|---|
| G-89-1 | Header 349 px on a phone | Next up starts under the first screen; one task visible |
| G-89-2 | Tick circle stretched to 20 × 44 | Looks broken; hard to hit |
| G-89-3 | Three number cards at about 100 px | Labels wrap; 200 px tall for three numbers |
| G-89-4 | Reminders settings form on the Dashboard | About 1,100 px of settings on a page for looking and acting |
| G-89-5 | Growth panel unboxed, two squeezed columns | Hard to read; looks unlike the rest |
| G-89-6 | Page about 10 screens long | People stop scrolling before Plan health |
| G-89-7 | Tablet = stretched phone, with small controls | Wasted space and missed taps |
| G-89-8 | Small details: 9 px "%", cut area names, Streamline heading squeezed, gratitude placeholder cut | Looks unfinished |

## 3. Business Objectives

| ID | Objective | Measure (360 × 740, sample plan) |
|---|---|---|
| BO-89-1 | The work is on the first screen | Next up heading starts at most 220 px from the top of the page; at least 3 Next up tasks fully above the bottom bar |
| BO-89-2 | Everything can be tapped | 0 controls under 44 × 44 px from 320 to 899 px, and on touch screens of any width (a plain link inside a sentence excepted, as in V86) |
| BO-89-3 | A page you can finish | Page height under 3,000 px at 360 px (from 6,193), every figure still reachable in one tap |
| BO-89-4 | Numbers fit | Due, Overdue and Blocked each on one line, labels not wrapped, at 320 px |
| BO-89-5 | Tablets get a tablet page | At 768 px, two columns; page height at least 30% lower than 5,652 px |
| BO-89-6 | Nothing lost | Every figure, link and action of today is still on the Dashboard or one tap away; desktop (900 px and up) unchanged apart from D-89-1 |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- The Dashboard (`/`) from 320 to 899 px, and touch screens of any width (`pointer: coarse`).
- Its cards: Next up, overall progress, the three number cards, the Growth panel, Plan health, Insights tabs, Energy
  budget, Gratitude, Your objectives, Streamline, Reminders.
- The four interface styles, light and dark, the three densities, English and Khmer.

**Out of scope**

- Desktop layout from 900 px up with a mouse (only D-89-1 touches it).
- What the numbers mean or how they are worked out; the dashboard API (no new field is needed).
- The Reminders settings themselves: they stay on Account settings, unchanged (V87).
- Other pages (Reports, Partners, Reviews; see Other candidates).

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-89-1 | Compact phone header with a Filters sheet (reuses V85 `BottomSheet` and the V86 compact head) |
| DL-89-2 | `components/dashboard/SummaryCard.tsx`: progress and the three numbers in one card on a phone |
| DL-89-3 | Next up phone rows with 44 px tick targets and **Start next task** in the card |
| DL-89-4 | `ReminderSummaryLine.tsx` in place of the Reminders card (D-89-1) |
| DL-89-5 | Folding summaries for Growth, Energy, Gratitude, Objectives and Streamline on a phone |
| DL-89-6 | Tablet grid (600 to 899 px) and touch sizes on coarse pointers |
| DL-89-7 | Tests, `e2e/dashboardPhoneV89.e2e.ts`, `docs/km-review-v89.csv`, CHANGELOG and User Guide sections, `docs/UAT_V89.md` |

## 5. Assumptions & Constraints

### Assumptions

- Many people open the Dashboard on a phone to see "how am I doing" and "what next", not to change settings.
- Today (`/today`) stays the main daily page; the Dashboard is the overview.
- The measurements above stand for a typical small plan; a bigger plan makes the page longer, not shorter.

### Constraints

- The stack does not change (CLAUDE.md): React, MUI, no new library.
- DESIGN.md: controls at least 44 px; one primary button per screen; dates never wrap; the path truncates with a
  tooltip.
- 600 px stays the phone breakpoint and 900 px the desktop one (theme `sm` and `md`); no new breakpoint numbers.
- `DashboardPage.tsx` is 637 lines; new parts go into their own files so it shrinks, not grows (limit 800).
- `ReminderSettingsCard` is shared with Account settings; V89 does not change it, only where the Dashboard shows it.
- Shared files: `km.ts` gets one `// V89 ...` block at the end; `App.tsx` and `nav-items.ts` are not touched.
- New-code coverage at least 80%; Sonar new-code gate.

### 5.3 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-89-1 | The Reminders card on the Dashboard? | **A.** Replace it at every width with one line, "Reminders: morning at 08:00, evening off · Change", linking to Account settings. **B.** Only on a phone; desktop keeps the full card. **C.** Keep the full card everywhere. | **A**: the same settings already live on Account settings; a settings form does not belong on an overview, and **B** keeps two places to maintain | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-89-2 | The Vision Area and Period menus on a phone? | **A.** One **Filters** button (with a count when a filter is on) that opens a bottom sheet with both menus. **B.** Keep both menus, side by side on one row. | **A**: same as Tasks and Steps after V86; **B** still costs about 70 px | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-89-3 | Overall progress and the three numbers on a phone? | **A.** One **Summary** card: progress bar with "17% overall" and the plan counts on top, then Due, Overdue and Blocked in one row of three, short labels, each a link. **B.** Keep the progress card, put the three numbers in a 2 + 1 grid. | **A**: about 150 px instead of 330 px, nothing removed | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-89-4 | Growth, Energy, Gratitude, Objectives and Streamline on a phone? | **A.** Each folds behind a button that shows its one-line summary (for example "Energy: 0 charge · 5 neutral · 0 drain"). **B.** One "More insights" button for all five. **C.** Keep them open. | **A**: people still see each answer without opening it; **B** hides too much behind one tap | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-89-5 | Tablets (600 to 899 px)? | **A.** Two columns, and 44 px controls whenever the screen is touch, at any width. **B.** Leave tablets as they are. | **A** | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |
| D-89-6 | Where do **Start next task** and **New task** go on a phone? | **A.** **Start next task** moves into the Next up card, under its heading (the one primary); **New task** becomes a + button beside the greeting. **B.** Both stay in the header, side by side. | **A**: the action sits with the task it starts; saves about 100 px | A (recommended option; built on the product owner's instruction to implement all phases, 23 Dec 2026) |

## 6. Functional Requirements

Unless a requirement says otherwise, "on a phone" means below 600 px, and nothing changes at 900 px and up with a
mouse.

### 6.1 WP1 A compact header

| ID | Requirement |
|---|---|
| FR-89-01 | On a phone the header is: the greeting (one line, ending in "…" if the name is long), the date and "{n} tasks due this week" on one line, and on the right of the greeting a **Filters** button and a + **New task** button, each 44 × 44 px with a name. |
| FR-89-02 | **Filters** opens the V85 bottom sheet with the Vision Area and Period menus and a **Clear** button. When a filter is on, the button shows a count, and a one-line chip under the date says what is shown ("Career · This quarter", press to change). The filters stay in the address as today. |
| FR-89-03 | The header is at most 130 px tall at 320 px with no filter on. |
| FR-89-04 | From 600 to 899 px the menus and buttons stay in the header on one row, at 44 px tall. |

### 6.2 WP2 Today made to fit

| ID | Requirement |
|---|---|
| FR-89-05 | The Next up tick is a round 24 px circle inside a 44 × 44 px target, at every width. It is never stretched. |
| FR-89-06 | On a phone, **Start next task** (the one primary button, FR-78-08) sits under the Next up heading, with the task's title in its name ("Start next task: Call the bank"). When there is no task to start it is not shown, and **New task** in the header is not made primary on a phone (the + is enough). |
| FR-89-07 | On a phone, a Next up row is: tick, title (up to 2 lines; the full title in the record drawer), then one line of priority and due date. The task code moves to the screen-reader name and the drawer. A row is at most 88 px tall for a title of two lines. |
| FR-89-08 | **View all tasks** and the "{n} Critical · {n} High open" line are 44 px tall as a whole row link. |
| FR-89-09 | On a phone the overall progress and the three numbers are one **Summary** card (D-89-3 A): a progress bar with "17% overall", the counts line, then Due {period}, Overdue and Blocked in one row of three equal cells, each a 44 px link to its list. Labels are short ("Due", "Late", "Blocked") with the full label as the accessible name; a zero Overdue or Blocked shows a check and "None" on one line. |
| FR-89-10 | The Summary card keeps the 12-week change ("+3 over 12 weeks") and the moonshot line when there are moonshots. |
| FR-89-11 | Every text in the ring, bar and numbers is at least 12 px (today the "%" is 9 px). |

### 6.3 WP3 A shorter page

| ID | Requirement |
|---|---|
| FR-89-12 | The Reminders card is replaced by one line (D-89-1 A): "Reminders: {summary} · Change", where the summary is "off", or the kinds and times turned on, for example "morning at 08:00, evening at 19:00". **Change** opens Account settings at the reminders card. |
| FR-89-13 | On a phone, Growth, Energy budget, Gratitude, Your objectives and Streamline each fold behind a 48 px button (the `MobileCollapse` pattern) whose text is the card's name and its one-line answer (D-89-4 A): Growth "Own a home: 0 of 1 goals done"; Energy "0 charge · 5 neutral · 0 drain"; Gratitude "1 logged this week"; Objectives "3 of 6 met"; Streamline "0 open reviews". Opening one keeps the others as they are. |
| FR-89-14 | A folded card remembers that it is open for the rest of the visit; next visit, all start folded. |
| FR-89-15 | The Insights tabs stay open (they hold the "no next action" prompts, V44). |
| FR-89-16 | The zone headings (Today, Plan health, Insights) stay; with the cards folded, Plan health starts within the third screen at 360 px. |

### 6.4 WP4 Sections that fit a phone

| ID | Requirement |
|---|---|
| FR-89-17 | The Growth panel sits in a card like every other section, at every width. On a phone each measure shows its label on one line and its value under it, left-aligned ("Planned steps done %" / "Not measured yet · target 70"). The three group links are 44 px tall. |
| FR-89-18 | On a phone the Growth progress chart is 200 px tall, shows every third week on the axis, and its legend is a row of 44 px toggle chips that wrap; the 12 weeks also read as a table ("View as table", like other charts). |
| FR-89-19 | Vision area names wrap to two lines instead of being cut, at every width; the bar sits under the name on a phone. |
| FR-89-20 | The Streamline heading, caption and its two links stack on a phone: heading, caption on the full width, then **All reviews** and **View as table** on one row, each 44 px tall. |
| FR-89-21 | Gratitude on a phone: the text box on its own full-width row with the placeholder "What went well?", then the category menu and **Log it** on one row; **Remove** is 44 × 44 px. |
| FR-89-22 | The obstacle row in Insights: title link, **Convert** and the type chip are 44 px tall, or the whole row is one 44 px link with **Convert** in its ⋮ menu. |
| FR-89-23 | Every control on the Dashboard is at least 44 × 44 px on a phone and on a touch screen (BO-89-2). |

### 6.5 WP5 A real tablet layout

| ID | Requirement |
|---|---|
| FR-89-24 | From 600 to 899 px the zones use two columns: Next up full width; Summary and Insights tabs side by side; Vision Area progress and Goals and tasks by status side by side; the account cards in two columns. |
| FR-89-25 | The full-size ring (140 px) shows only from 900 px; from 600 to 899 px the Summary card of FR-89-09 is used, with full labels. |
| FR-89-26 | On a touch screen (`pointer: coarse`) controls are 44 px at every width, so a tablet in landscape (1,024 px) is also easy to tap. With a mouse, desktop sizes stay. |

### 6.6 WP6 Checks

| ID | Requirement |
|---|---|
| FR-89-27 | A browser check `e2e/dashboardPhoneV89.e2e.ts` runs at 320, 360, 390, 768 and 1,024 px (touch at the first four) and fails on: sideways scroll; any control under 44 px; Next up below 220 px; fewer than 3 Next up rows above the bottom bar at 360 px; page height over 3,000 px at 360 px; text under 12 px; an axe violation. |
| FR-89-28 | The existing Dashboard tests (`dashboardCards.test.tsx`, `dashboardV25.test.tsx`, `InsightTabs.test.tsx`, `motion.test.tsx`) and the V86 phone checks still pass. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-89-01 | Works in the four styles, light and dark, three densities, English and Khmer (Khmer lines are taller; BO-89-1 is checked in Khmer too, with 3 rows allowed to start at most 40 px lower). |
| NFR-89-02 | No axe violation at any measured width; every folding button has `aria-expanded`; the Filters sheet traps focus and returns it to the button when closed. |
| NFR-89-03 | The phone Dashboard needs no new request: the one summary request still feeds it all; folded cards that load their own data (Objectives, Streamline) load when opened. |
| NFR-89-04 | Largest contentful paint on a mid-range phone (Chrome throttling "Slow 4G", 4× CPU) no worse than today; it should improve, because folded cards load later. |
| NFR-89-05 | Every new string has a Khmer draft in `docs/km-review-v89.csv`. |
| NFR-89-06 | Data stays scoped to the signed-in person (rule 13); no plan data changes. |

### Business rules

| ID | Rule |
|---|---|
| BR-89-1 | Folding hides a card from view only; every figure it holds stays one tap away and is unchanged. |
| BR-89-2 | One primary button per screen stays (FR-78-08): on a phone it is **Start next task**, or the Getting started action for a new plan. |
| BR-89-3 | The Dashboard never holds a settings form; settings live on Account settings (D-89-1). |

### Data and API

None. No table, column, endpoint or migration. The Reminder summary line reads the settings the card already reads.

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-89-01 | On a 360 × 740 phone, I open the Dashboard and see my greeting, then Next up with **Start next task** and at least three tasks, without scrolling. |
| AC-89-02 | The tick circles are round. I tap one with my thumb and the task is done. |
| AC-89-03 | I press **Filters**, choose Career and This quarter, and close the sheet. The button shows 2, a chip says "Career · This quarter", and the numbers change. Sharing the address keeps the filter. |
| AC-89-04 | At 320 px, Due, Late and Blocked fit on one row, with no wrapped label. Pressing Late opens the overdue tasks. |
| AC-89-05 | With no blocked task, Blocked shows a check and "None" on one line. |
| AC-89-06 | The Reminders card is gone; one line says what is on and **Change** opens Account settings at my reminders. |
| AC-89-07 | On a phone, Energy budget shows "Energy: 0 charge · 5 neutral · 0 drain" folded; I open it and see the full card. |
| AC-89-08 | The Growth panel is in a card; each measure has its label above its value, nothing squeezed. |
| AC-89-09 | "Health and family wellbeing" shows in full in Vision Area progress. |
| AC-89-10 | At 360 px the page is under 3,000 px tall with the sample plan. |
| AC-89-11 | On a 768 px tablet the page has two columns and every control is easy to tap. |
| AC-89-12 | On a 1,024 px touch tablet, controls are 44 px; on a 1,024 px laptop with a mouse, the Dashboard looks as before. |
| AC-89-13 | At 1,280 px with a mouse, the Dashboard is the same as today, except the Reminders line (D-89-1). |
| AC-89-14 | In Khmer at 360 px, AC-89-01 to AC-89-04 hold. |
| AC-89-15 | With a screen reader I hear "Start next task: Call the bank", "Overdue tasks, 1", and whether each folded card is open. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-89-1 to D-89-6 | Answers recorded here |
| 2 Header and Today | FR-89-01 to FR-89-11 | The work on the first screen; round ticks; Summary card |
| 3 Shorter page | FR-89-12 to FR-89-16 | Reminders line; folding summaries |
| 4 Sections and tablet | FR-89-17 to FR-89-26 | Readable Growth, chart, areas, Streamline, Gratitude; two-column tablet |
| 5 Checks and docs | FR-89-27, FR-89-28, Khmer drafts, guide, UAT script | AC-89-01 to AC-89-15 checked |

Phase 2 alone fixes the worst of it (the first screen and the ovals) and can be released on its own.

**Build note (Phases 2 to 5, built on `mony070-agent-2`):** built as proposed, with these differences.

Measured in Chromium with the sample plan, 740 px high on phones. "Next up" is the top of its heading, not of the zone, so
it is not the same point as in Section 2.

| Width | Page height | Header | Next up heading | Controls under 44 px | Next up rows above the bottom bar |
|---|---|---|---|---|---|
| 320 px | 6,694 → 2,647 | 349 → 64 | 503 → 206 | 17 → 0 | 0 → 4 |
| 360 px | 6,172 → 2,491 | 349 → 64 | 503 → 206 | 17 → 0 | 1 → 4 |
| 390 px | 5,949 → 2,397 | 269 → 64 | 423 → 206 | 17 → 0 | 2 → 4 |
| 600 px | 5,841 → 4,186 | 242 → 145 | 400 → 303 | 35 → 0 | 5 → 5 |
| 768 px | 5,628 → 3,856 | 141 → 145 | 309 → 313 | 35 → 0 | 5 → 5 |
| 1,024 px, touch | 4,783 → 4,072 | 64 → 68 | 228 → 232 | 35 → 0 | 5 → 5 |
| 1,024 px, mouse | 4,783 → 3,818 | 64 → 64 | 228 → 228 | desktop sizes | 5 → 5 |
| 1,280 px, mouse | 4,063 → 3,026 | 64 → 64 | 228 → 228 | desktop sizes | 5 → 5 |

In Khmer: 360 px is 2,665 px tall with Next up at 208 px and 3 rows above the bar; 768 px is 3,929 px. No page scrolls
sideways and no text is under 12 px. With a mouse the page is shorter only because the Reminders card is gone.

- **Desktop with a mouse stays as it was (FR-89-05, FR-89-17, FR-89-19).** These three say "at every width", but AC-89-13
  says the desktop must not change. The Growth card and the two-line area names are for screens below 900 px; the 24 px
  tick is for those and for touch screens. A mouse keeps the 20 px circle.
- **"Your objectives" loads when its button comes near the screen, not when it is opened (NFR-89-03).** "3 of 6 met"
  (FR-89-13) can only be known from its own request. Streamline's suggestions wait until it is opened.
- **What a screen reader hears.** "Overdue Tasks, 1 (Late)": the visible word is part of the name. A zero is "Blocked
  Tasks, None".
- **Folded Growth reads "Growth: Own a home, 0 of 1 goals done"**, with a comma, so there are not two colons in one line.
- **The numbers' small notes** ("7 completed this month") are one line under the three numbers.
- **"Change" is in the text colour, underlined,** not in the accent: teal is too light on the page background.
- **The Reminders line** also names the week plan, the weekly review and the report reminder when they are on.
- **The blocked reason and the task code** are in the record drawer; a phone row still shows the status.
- **Largest contentful paint is about 0.2 s later (NFR-89-04, not met as written).** On a 360 px phone with "Slow 4G" and
  a 4× slower CPU the median went from 10.6 to 10.8 s (two runs of five each). The largest thing on the first screen used
  to be the greeting; it is now a Next up task, which waits for the data. The greeting itself shows about 0.1 s sooner
  and the Dashboard's data is complete about 0.5 s sooner.
- **Plan health starts at 1,049 px at 360 px** (2,447 before), so in the second screen (FR-89-16).
- **Two densities, not three (NFR-89-01).** The app has Comfortable and Compact; both were checked.
- **One axe finding stays at 1,024 px**, outside the Dashboard and older than V89: the avatar button in the app header has
  a name that does not hold its visible initials. The check there covers the page content only.
- **The saved pictures of `interface-styles.e2e.ts`** for the Dashboard must be made again on the Mac that made them.

### Tests to add

- `SummaryCard.test.tsx`: short labels and accessible names, "None" for zero, links carry the area scope, the 12-week
  change and moonshot line.
- `DashboardPage` phone tests (mocked 360 px media query): Filters sheet, chip, + button, **Start next task** in Next
  up, one primary button, folding summaries, Reminder summary text for off / morning / both.
- `NextUpList.test.tsx`: tick target 44 px with a round 24 px circle.
- `e2e/dashboardPhoneV89.e2e.ts` as FR-89-27, with the V86 seed account plus the five tasks used for this BRD.
- Style snapshots in `interface-styles.e2e.ts` updated for the Dashboard at 360 px.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| People miss figures that are now folded | Each fold shows its one-line answer; one tap opens it; usability check with 3 people in UAT |
| Desktop users miss the Reminders card | The line says what is on and links straight to the card; Account settings is unchanged |
| Two places to keep in step (Summary card and desktop KPI cards) | Both read the same values; tests check the same numbers in both |
| Touch detection wrong on some laptops with touch screens | `pointer: coarse` follows the main pointer; a touch laptop with a mouse keeps desktop sizes, which still work |
| Another agent changes `DashboardPage.tsx` or `global.css` | New parts in their own files; merge `origin/main` before each phase (CLAUDE.md) |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-89-1 to D-89-6; UAT on their own phone and a tablet |
| Khmer reviewer | Reviews `docs/km-review-v89.csv` |
| Developer (Claude Code) | Builds phases 2 to 5 on its own branch, tests and documentation |

### Open questions

1. Should the Dashboard on a phone offer a link to Today at the top ("Your day: 3 to do"), since Today is the daily
   page? (Proposed: no; the bottom bar already has Today.)
2. Should folded cards remember being open across visits? (Proposed: no in V89; start folded so the page stays short.)
3. Should the 12-week Growth chart and the progress trend merge into one chart? (Proposed: later; they measure
   different things.)

### Other candidates considered for V89

| Candidate | Why not now |
|---|---|
| Phone versions of Partners, Reviews and Reports (BRD 86, open question 2) | Next after V89, with the same checks |
| A customisable Dashboard (hide or reorder cards) | Bigger; folding covers the phone need |
| Pull to refresh | The page already refreshes after each action; small gain |
| Reviewing Khmer inside the app (BRD 86/87 candidate) | Still a good next BRD; V89 adds a few strings to review |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-89-1 to D-89-6 | |
