# Business Requirements Document

> **Document note:** BRD **V124.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V124 **replaces the look and layout of the Timeline** under Vision Map with a
> planning calendar that matches the tree of [V122](BRD_VMS_v122.md). It removes no feature, field, address or data.
>
> **Source:** the product owner's request of 27 Dec 2026: "please write next BRD version for improvement UX/UI
> enhancement replace current vision map timeline under page vision map to follow modern web vision map timeline from
> attachment i provided", with a working prototype (`VisionMap-Timeline.html`), its source code
> (`VisionMap-Timeline-Source.zip`), and a description of the design, colours, interactions and recommended settings.
>
> **How the request was read:** "current vision map timeline" is the Timeline everywhere it is shown: the **Timeline tab**
> with all dreams (`/vision-map/timeline`), the **Timeline of one dream** (`/dreams/{id}?view=timeline`), and the shared
> plan, which draws the same calendar for reading only. The prototype is the model for **layout and interaction**; where
> it does less than VMS does today, VMS keeps what it has (section 2.4).
>
> **Checked against** `main` at `2ef43e8` (V123). The app and the prototype were both run in Chrome with **the same
> sample plan** (one dream, 3 goals, 10 steps, 9 tasks; 4 items without a date), at 1440 × 900, 1100 × 800 and
> 390 × 844. "Measured" means there; "code" means read in the source. No people were observed.
>
> **Pictures and prototype:** [assets/v124](assets/v124). The sample data in this copy was replaced with invented data,
> because the repository is public and the original held a person's name and work items. Nothing else was changed.
>
> **Document ID:** BRD_VMS_v124 · **Status:** Built, UAT and Khmer review to do
> ([UAT_V124.md](../UAT_V124.md)). On 27 Dec 2026 the product owner asked to "implement all phases", which is read as option A for D-124-1 to D-124-8 ·
> **Date:** 27 Dec 2026

---

## 1. Executive Summary

The Timeline can do a lot, but it is hard to read. It opens so far zoomed out that a task is a 10 px mark, its colours
say "red" for work that has only just begun, and it looks like another product than the new Map. V124 gives it a
**summary card**, a **two-week calendar**, **one colour for each level**, and lets people **finish work and change dates
where they see them**.

| # | Problem found today | What V124 does |
|---|---|---|
| P-1 | The Timeline tab opens on "Month", which shows 140 days. 13 of 19 bars are under 24 px wide | Opens on **2 weeks**: a one-day task is at least 48 px wide and shows its percentage |
| P-2 | Zoom names do not say what is shown: Week shows 25 days, Month 140, Quarter 263, Year 702 | Each name shows that period |
| P-3 | Bars are filled red, amber or green by percentage: a dream at 9% looks like an alarm | Colour tells the level; green is only for finished, and red only for late |
| P-4 | Dates in the header are cut off ("M 2", "W 3") for 27 of 38 days in This month; the word "Today" covers the date beside it | Weekday above, date below, today highlighted |
| P-5 | 12 of 19 titles are cut in the left column | A wider column, and an icon for each level |
| P-6 | The filters and tools take four bands above the calendar on the tab; the first plan row starts 582 px down | One summary card, one row of filters, one row of calendar tools |
| P-7 | A task cannot be completed, and no date can be typed, without opening its record | A tick circle in the row, and dates changed in the Table |
| P-8 | There is no Find on the Timeline | The Find of the Map |
| P-9 | Moving a goal or step whole changes its target date but not its start date, so the bar gets longer (found in V112, still in the code) | The bar keeps its length (D-124-8) |

### Before and after

| Computer, 1440 × 900 | Today, tab (measured) | Today, one dream (measured) | Prototype (measured) | V124 (target) |
|---|---|---|---|---|
| Top of the first plan row | 582 px | 426 px | 444 px, without the VMS header | **at most 500 px, both** |
| Whole rows on the first screen, long plan | 8 | 13 (worked out) | 10 | **at least 9**; Compact **at least 11** |
| Row and bar height | 36 and 20 px | 36 and 20 px | 42 and 25 px | **42 and 25 px**; Compact 34 px |
| Days in view at first | 140 | one month | 14 | **14** |
| Titles cut | 12 of 19 | – | 4 of 19 | **at most 6 of 19** |

**One thing gets worse:** on the page of one dream the first screen shows fewer rows than today, because of the summary
card and the taller rows asked for. Compact wins most of them back.

| Today | Prototype |
|---|---|
| ![Today](assets/v124/today-desktop.png) | ![Prototype](assets/v124/prototype-desktop.png) |

**On a phone the prototype is not better than today.** Its first row starts 703 px down and 2 rows fit; today's list
starts at 413 px, shows 3, and puts late work first. V124 keeps the list (D-124-7).

**The decision to look at first is D-124-3**, the colours: the prototype does not mark late work at all, and its colours
for "Step" and "Completed" are nearly the same.

## 2. Project Background

### 2.1 What exists and stays

| Built in | What | In V124 |
|---|---|---|
| V16 | All dreams grouped by vision area; marks for commitment, milestones, reviews and follow-ups; worked-out dates with a dashed end; work that runs past its parent; busy band; Print; Excel sheet | Stays |
| V49 | Quick filters, Calendar and Table, Date problems, Move dates with Undo, sentences that explain a bar, keys, list on a phone | Stays; new place or look |
| V72.1 | Goals, steps and dreams have a start date of their own | Can now be changed on the Timeline |
| V101, V122 | Filters and View menus, chips, dream summary card, tick circle, density | Used on the Timeline |
| V102, V102.1 | Archive and restore, hide and show | Stays |
| V120, V121 | The page keeps its content and place while saving; records open over the page | Must hold |
| V123 | Buttons and chips | Used as they are |

### 2.2 What the request asks for, and where it is answered

| Asked | Today | Requirement |
|---|---|---|
| Summary card with dream selector and progress | A select box and a path | FR-124-01 to 04 |
| Previous, Today, Next | Exists | FR-124-08 |
| Two-level date header, today highlighted, weekend shading | Header cut off; shading exists | FR-124-12, 13 |
| Rounded bars with percentages | Exists, different colours | FR-124-15 to 20 |
| Dream → Goal → Step → Task, expandable; fixed left column | Exists | FR-124-14 |
| Notice for unscheduled items with **Set dates** | Exists as **Show** | FR-124-28 |
| Drag to move, right edge to extend, keyboard | Exists | FR-124-24 to 27 |
| Edit start and due dates directly | Only in the record | FR-124-23 |
| Week, 2 weeks, Month | No 2 weeks | FR-124-09, 10 |
| Standard and Compact | Not on the Timeline | FR-124-07 |
| Expand and collapse levels | Only all or nothing | FR-124-11 |
| Search | Missing | FR-124-05 |
| Needs attention, Due this week, Hide completed, priority, status | Exists | FR-124-05, 06 |
| Several dreams together | Exists as the tab | FR-124-03 |

Recommended settings in the request: Calendar, 2 weeks, rows 42 and 34 px, bars 25 px, Inter, primary `#3658CE`,
background `#F6F8FC`, Move dates off until it is turned on. All are followed, except font and colours, which are
D-124-2.

### 2.3 Where the prototype and the rules of VMS disagree

| Prototype | VMS rule | Answer in V124 |
|---|---|---|
| Own blue and Inter. Inter has no Khmer letters | The colours of the person's style (D-122-2, answered A) | D-124-2 |
| Teal for steps; the Map uses lavender for steps, the prototype uses lavender for dreams | One meaning for each colour | D-124-3: the Map follows |
| "Step" and "Completed" fills have the same lightness (1.02:1), so they look alike to many colour-blind people | Nothing is told by colour only | FR-124-16: a finished bar also has a check |
| Edges of the bars have 1.3 to 1.8:1 against white | 3:1 for controls (WCAG 1.4.11) | NFR-124-02 |
| Text of 10 and 11 px | At least 12 px, 13 px in Khmer | DESIGN.md |
| Two solid buttons: New dream and Add goal; a colour gradient on the card | One solid button; no gradients | As in V122 |
| Square tick box | Round = complete, square = select (V122) | Round |

### 2.4 Where the prototype does less than VMS (keep VMS)

The prototype is a sample with data in the browser. **Copying its code would lose the following**, so it is a model, not
a base to paste in.

| Topic | Prototype | VMS keeps |
|---|---|---|
| Late work | Not marked: the late step of the sample plan looks like any other | Red end and the word **Late** |
| Moving a goal | Its steps and tasks stay behind, without a word (measured) | Asks: this one, or everything under it |
| Undo | None (measured) | 10 seconds after each change |
| Date rules | Accepts any date | The server's rules, with the reason when it refuses |
| Dates that were worked out | Not told apart | Dashed end and a sentence |
| Tasks that end after their step, steps out of order | Not shown | Date problems, hatched part |
| Marks, busy band, Quarter, Year, Fit plan, Print, legend of marks | Missing | All |
| Dragging the start of a task | Only the right edge | Both ends |
| Wide plans | One page at a time | Scrolls freely |
| Removing, blocked without a reason, status words | As listed in V122, section 2.4 | As V122 |
| Needs attention | Late, Blocked **and Waiting** | Late and Blocked, as on the Map |
| Due this week | Monday to Sunday, finished ones too | Today to Sunday, unfinished only |
| Green bar | Whenever progress is 100% | Only when the status is Completed |
| Keyboard | Focus is lost after folding a row (measured) | Arrow keys between rows; focus stays |
| Not there at all | – | Hide and show, archived items, Khmer, dark mode, all styles |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-124-1 | What is due in the next days is read at a glance | On first open of the sample plan, every task due in the next 9 days shows a bar with its percentage |
| BO-124-2 | Map and Timeline are one workspace | Same card, filters, icons, level colours and density on both |
| BO-124-3 | Planning needs fewer windows | A task is completed, and a start or due date changed, without opening the record |
| BO-124-4 | Nothing is lost | Every action of today's Timeline is still there; its present tests pass, changed only where a requirement says so |

## 4. Project Scope & Deliverables

### Project Scope

**In scope:** the Timeline of all dreams, of one dream and of a shared plan; Calendar, Table and the phone list; all
interface styles in light and dark; the colour of the step icon on the Map (D-124-3); two date repairs from V112
(D-124-8).

**Out of scope**

- Management Report, Reports, the overview of dreams, and the Excel Timeline sheet.
- The rest of V112: the window "Move dates" for phones and whole dreams, suggested dates, Catch up, paused dreams.
- Lines between steps that wait for each other, critical path, and a picture export.
- New fields and new date rules.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-124-1 | Summary card, filter row and calendar tools |
| DL-124-2 | New calendar: header, rows, bars, legend |
| DL-124-3 | Tick circle, dates in the Table, Set dates |
| DL-124-4 | Complete moves and Undo of goals and steps |
| DL-124-5 | DESIGN.md section "Timeline", with the exceptions decided here |
| DL-124-6 | Tests, CHANGELOG, User Guide, Khmer drafts (`docs/km-review-v124.csv`), `docs/UAT_V124.md` |

## 5. Assumptions & Constraints

### Assumptions

- People open the Timeline mostly to see the coming days. Not tested; the choice of zoom is remembered for each person.
- "Follow the prototype" means its structure and behaviour, not its missing rules.

### Constraints

- The stack does not change; no new library.
- **No migration and no server change.** All needed calls exist.
- `TimelineView.tsx` has 781 lines and the limit is 800, so the card, header and rows become parts of their own. The
  rules in `utils/timeline.ts` and `dateProblems.ts` are kept.
- The old look is replaced, not kept beside the new one. New-code coverage at least 80%.

### 5.1 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-124-1 | How much to build? | **A.** All, in four building phases. **B.** Only the new look (phase 3). | **A** | A |
| D-124-2 | Which colours and font for the page? | **A.** The person's interface style and font, as answered for the Map in D-122-2. The default blue is already close to the prototype's: `#2855D9` since V123. **B.** The prototype's `#3658CE`, `#F6F8FC` and Inter, on this page only. | **A**: with B, Map and Timeline would differ again, and Khmer needs a second font | A |
| D-124-3 | What does the colour of a bar tell? | **A.** The level, as in the prototype: dream lavender, goal blue, step teal, task slate; Completed is green and Waiting amber. Added: Blocked is rose, late keeps its red end and word. The step icon on the Map changes from lavender to teal. **B.** As A, but the Map keeps its lavender step. **C.** Status and percentage, as today. | **A**: one colour for one level on both pages | A |
| D-124-4 | What do the zoom names mean? | **A.** Week 7 days, 2 weeks 14, Month one month, Quarter three months, Year twelve, and Fit plan. This month becomes Month. **B.** Only 2 weeks is added; the others stay as they are. | **A**: today "Week" shows 25 days and "Year" almost two years | A |
| D-124-5 | How do one dream and all dreams belong together? | **A.** Both addresses stay and look the same. The title of the card opens the list of dreams, with **All dreams** at the top. **B.** They stay two pages with different heads, as today. | **A**: this is the prototype's "All dreams", and old links work | A |
| D-124-6 | Can a task be completed on the Timeline? | **A.** Yes, with the round tick of the Map and its rules and Undo. **B.** No, only in the record, as today. | **A** | A |
| D-124-7 | What does a phone show? | **A.** Today's list (Late, This week, Next week, Later) with the new card, icons and tick. **B.** The prototype's small calendar. | **A**: more rows, late work first, large enough controls | A |
| D-124-8 | Are the two date defects found in V112 repaired here? | **A.** Yes, first: FR-112-04 and FR-112-05. **B.** They wait for V112. | **A**: V124 invites people to drag; a move must be right first | A |

## 6. Functional Requirements

Written for the recommended option of every decision.

### 6.1 WP1 Summary card, filters and tools

| ID | Requirement |
|---|---|
| FR-124-01 | On the Timeline of one dream, the summary card of V122 replaces the select box, the path and **See with other dreams**. It shows the same content as on the Map. |
| FR-124-02 | On the tab with all dreams the card is titled **All dreams** and shows the number of dreams, goals and steps, tasks done, and the counts of late, blocked and due this week. It shows no overall progress, because dreams are not added up elsewhere. |
| FR-124-03 | The title opens the list of dreams, with **All dreams** first. Choosing changes the address; Back returns. Zoom, Find and filters stay. |
| FR-124-04 | The only solid button is **Add goal** for one dream and **New dream** for all dreams. |
| FR-124-05 | One filter row: Find with a `/` hint, **Needs attention**, **Due this week**, **Hide completed**, and on the right **Filters** and **View**. Find looks at title, code and owner and shows a match with its parents, open. |
| FR-124-06 | **Filters** holds vision area (all dreams only), priority, status, Show archived and Show hidden. What is on stands below as a chip that can be removed, with **Clear all**. The filter box that is always open on the tab goes away. |
| FR-124-07 | **View** has **Density** Standard or Compact, one choice for Map and Timeline (changes FR-122-09, which kept it for the tree), and today's entries: marks, busy band, legend, keys, Print. |
| FR-124-08 | One row of calendar tools, at the top of the calendar: Previous, **Today**, Next, the dates in view ("Dec 23, 2026 – Jan 5, 2027"), zoom, **Calendar / Table**, **Date problems (n)**, **Move dates**, **Fold**. The dates in view follow the scrolling. |
| FR-124-09 | Zoom: Week, **2 weeks**, Month, Quarter, Year, Fit plan, each showing that period in the width of the calendar. In 2 weeks a day is at least 48 px wide; if they do not fit, the calendar scrolls. Previous and Next move one such period. |
| FR-124-10 | It opens on Calendar and 2 weeks, with today after about a third of the width. One dream opens with the same rows open as on the Map (down to its tasks; a large plan down to its steps, V101), where today its tasks are closed. All dreams start closed, as today. A person's own choice is remembered. Old links and saved views open on the zoom nearest to the days they showed before. |
| FR-124-11 | **Fold** offers Expand all, Collapse all, Goals only and Down to steps, the words of the Map. |

### 6.2 WP2 Calendar

| ID | Requirement |
|---|---|
| FR-124-12 | The header has two levels: in Week, 2 weeks and Month the weekday above and the date below, and the month name on the first of a month; in the longer zooms the period above and its parts below. No date is cut off, and no label covers another. |
| FR-124-13 | Today has a tinted column, a highlighted date and a line through all rows. Weekends have a quiet shade in Week, 2 weeks and Month. |
| FR-124-14 | The left column stays while the calendar scrolls. A row has: arrow or tick circle, level icon, code, title, "Late" or "Blocked", **+** for adding a child, and ⋮. Icons are those of `concept-icons.tsx`. The default width is 360 px; it can be dragged, as today. A cut title is shown in full on hover and focus. |
| FR-124-15 | Rows are 42 px and bars 25 px high; Compact rows are 34 px. The bar shows its progress as a darker part and always the number; the title stands in it when there is room. Outside the bar it is not repeated, because the left column has it. |
| FR-124-16 | Colour of a bar, first that fits: Completed green with a check, Blocked rose with its icon, Waiting amber, else the level: dream lavender, goal blue, step teal, task slate. 100% without the status Completed keeps the level colour. |
| FR-124-17 | A late bar keeps its red end and the row says **Late**. Dashed ends, the hatched part, the day of completion and the marks stay. |
| FR-124-18 | Dream rows have a light lavender tint and goal rows a light blue one, no stronger than the goal row of the Map. |
| FR-124-19 | When a bar is outside the days in view, the row shows a small button at that side with its date, "← Dec 20" or "Jan 14 →", that brings it into view. |
| FR-124-20 | Below the calendar one line explains the colours: Dream, Goal, Step, Task, Completed, Waiting, Blocked, Late. The legend of the other signs stays in View. |
| FR-124-21 | With all dreams, the rows stay grouped by vision area. |

### 6.3 WP3 Working on the Timeline

| ID | Requirement |
|---|---|
| FR-124-22 | The tick circle of a task works as on the Map (FR-122-20 to 22): Completed and 100%, suggestion for the parent, "What changed?" for a blocked task, Undo. |
| FR-124-23 | The Table has the columns **Plan item, Start, Due, Status, Progress, Owner**, with levels and folding like the calendar. Start, Due and Status are changed in their cell with the controls of V103, with "Saved", the reason of a refusal, and Undo. A worked-out date is marked; choosing one makes it the item's own. A task must keep its due date. |
| FR-124-24 | **Move dates** is off each time the page is opened (changes FR-49-09), and is offered as today with a mouse. While it is on, one line says how it works, and the new dates show beside the bar during the drag. |
| FR-124-25 | A bar is moved by its middle, and its end by its right edge. The left edge changes the start date, now also for goals and steps. A dream is not dragged, as today. |
| FR-124-26 | Moving a goal or step still asks whether what is under it moves too. Start and target move by the same number of days; an empty date stays empty (FR-112-04). Shift + ← → on a goal or step moves it whole. |
| FR-124-27 | Undo brings back every date of the move. What cannot be put back is named with its present date (FR-112-05). |
| FR-124-28 | "4 items have no date" stands in one line above the header with **Set dates**. It opens the list in a window over the page, where each item gets a date and is saved on its own, as today. The line goes away with the last item. |
| FR-124-29 | A press on a bar or a title opens the record in the drawer. |
| FR-124-30 | Changing between Map and Timeline of a dream keeps Find, the quick filters, Filters and density. |

### 6.4 WP4 Phone, tablet and shared plan

| ID | Requirement |
|---|---|
| FR-124-31 | Up to 600 px the list of V49 stays, with the card of V122 (at most 200 px high), level icons, status chip and tick circle. The Late group stays first. |
| FR-124-32 | On a tablet the calendar is shown; it scrolls with a finger and bars are not dragged. Dates are changed in the Table and the record. |
| FR-124-33 | A shared plan shows the new calendar without tick circles, add, menus and Move dates. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-124-01 | WCAG 2.2 AA. All keys of V49 stay, `/` goes to Find, and focus stays on the row after each change. A bar is read with its level, code, title, dates, status, progress and "Late". |
| NFR-124-02 | Text on a bar has 4.5:1 on both its parts; the edge of a bar has 3:1 against the row. The colours are design tokens with a light, dark and High contrast value, and pass the check for colour-blind readers together with an icon or word. |
| NFR-124-03 | Controls are at least 24 px on a computer, and 44 px on a touch screen. |
| NFR-124-04 | With 500 tasks all open, folding, changing zoom and the first move of a drag show their result within 200 ms on a normal laptop. Rows outside the screen are not drawn, as today, in both densities. |
| NFR-124-05 | Saving never blanks the calendar or changes its place (V120). |
| NFR-124-06 | English and Khmer, all six styles, light and dark, from design tokens only. Khmer is checked at 390 and 1280 px. The page never scrolls sideways from 320 px; only the calendar does. |
| NFR-124-07 | Print keeps every row, the header and the line of colours. |

### Business rules

| ID | Rule |
|---|---|
| BR-124-1 | The Timeline changes how dates are shown and edited, never what a date, status or progress means. |
| BR-124-2 | Red on the Timeline means late, and nothing else. |
| BR-124-3 | A level has the same icon and colour on the Map and on the Timeline. |
| BR-124-4 | A move is complete or it does not happen. |

### Data and API

| Item | Change |
|---|---|
| Database, server | None |
| Due date, status | The calls of V103 |
| Start date | The update calls that the forms and Move dates use now |
| Address | A new value for the zoom; the old ones are still understood |
| Kept in the browser | Density shared with the Map; zoom, open rows and marks as today |

## 8. User Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-124-01 | At 1440 × 900 a long plan shows at least 9 whole rows, for one dream and for all, and at least 11 in Compact. | Section 1 |
| AC-124-02 | I open the Timeline of one dream for the first time: its tasks show, 14 days are in view, today is marked, and each bar in view shows its percentage. | FR-124-09, 10, 13 |
| AC-124-03 | Week, 2 weeks, Month, Quarter and Year each show that period; Previous and Next move by it; the dates in view are right. | FR-124-08, 09 |
| AC-124-04 | No date in the header is cut off or covered, in any zoom, in English and Khmer. | FR-124-12 |
| AC-124-05 | I can tell a dream, goal, step and task apart, and find what is finished, waiting, blocked and late, also in a grey picture. | FR-124-16, 17 |
| AC-124-06 | From the title of the card I choose another dream, then All dreams, then press Back. | FR-124-03 |
| AC-124-07 | I tick a task: its bar is green with 100%, step and goal move, and Undo brings everything back. | FR-124-22 |
| AC-124-08 | In the Table I change a start date, a due date and a status, and see "Saved". A start after the due date is refused with the reason. | FR-124-23 |
| AC-124-09 | I drag a goal that has a start date 3 days later with everything under it: all bars keep their length, and one Undo puts all back. The same with the keyboard. | FR-124-26, 27 |
| AC-124-10 | A task whose bar is out of view has a button with its date; pressing it shows the bar. | FR-124-19 |
| AC-124-11 | I press Set dates, give an item a date, and its bar appears. | FR-124-28 |
| AC-124-12 | I use Find with an owner's name, change to the Map, and the same Find is on. | FR-124-05, 30 |
| AC-124-13 | On a phone late work stands first; I tick a task and open another without moving sideways. | FR-124-31 |
| AC-124-14 | An old link with a zoom, open rows and filters still opens that plan. | FR-124-10 |
| AC-124-15 | Every action of today's toolbar, View options and ⋮ menus is still there. | BO-124-4 |
| AC-124-16 | With the keyboard only I find a task, complete it, turn on Move dates and move another by a day. | NFR-124-01 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request, useful alone. No time estimate is given.

| Phase | Work | Requirements | Size |
|---|---|---|---|
| 1 Decide | D-124-1 to D-124-8 | – | Small |
| 2 Right dates | Whole moves and Undo of goals and steps | FR-124-26, 27 | Small |
| 3 The new look, computer | Card, filters, tools, zooms, header, rows, bars, legend, DESIGN.md, step colour on the Map | FR-124-01 to 21, 30, 33 | Large |
| 4 Working on the Timeline | Tick, Table, left edge, Set dates | FR-124-22 to 25, 28, 29 | Medium |
| 5 Phone and finish | Phone list, tablet, Khmer, all styles, performance | FR-124-31, 32, NFR | Medium |

### Tests to add

- Unit: days in view for each zoom and width; old zoom values; colour of a bar for every status and level; whole move
  with and without a start date, and its Undo; row heights in both densities with rows left out; Find with parents.
- Browser: AC-124-01, 02, 04, 07, 08, 09 and 13, axe, all styles.
- `VisionMapTimeline.test.tsx`, `VisionMapTimeline.v49.test.tsx`, `useTimelineReschedule.test.tsx`,
  `VisionTimelinePage.test.tsx`, `dreamPageV101`, `keepContentV120` and `visionTreeV122` stay green.
- The script of [UX_TEST_TIMELINE.md](../UX_TEST_TIMELINE.md) can be used again to compare V49 with V124.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| In a long plan most bars lie outside the two weeks | FR-124-19, Fit plan, and the zoom is remembered |
| People miss the colour of the percentage | The number is always on the bar |
| A feature of today's Timeline is lost in the change | Section 2.4 and AC-124-15 are the checklist; the date rules are not rewritten |
| Six colours are too many for a calm page | They are soft, stand only on bars, icons and two faint row tints, and are named as an exception in DESIGN.md |
| Card, filters and tools push the calendar down | Measured in AC-124-01; the line about items without a date shows only when there are any |
| V112 changes the same files | Its two repairs are done here first; V112 then builds on them |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-124-1 to D-124-8; accepts each phase |
| Participants who plan daily | Try AC-124-02 to 12 |
| Khmer editor | Checks the new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | | |
