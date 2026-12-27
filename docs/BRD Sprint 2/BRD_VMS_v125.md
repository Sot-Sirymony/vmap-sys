# Business Requirements Document

> **Document note:** BRD **V125.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V125 **replaces the look and layout of the Management Report** under Vision Map
> with an executive dashboard that matches the Map of [V122](BRD_VMS_v122.md) and the Timeline of
> [V124](BRD_VMS_v124.md). It removes no figure, filter, file, address or data.
>
> **Source:** the product owner's request of 27 Dec 2026: "please write next BRD version for improvement UX/UI
> enhancement replace current vision map management report under page vision map to follow modern web vision map
> management report from attachment i provided", with a working prototype (`VisionMap-ManagementReport.html`), its source
> code (`VisionMap-ManagementReport-Source.zip`), and a description of the structure, figures, features and design system.
>
> **How the request was read:** the page meant is the live report, `/vision-map/report`. A saved report, the reader's
> preview, a shared link and the coach's view draw the **same Summary** with the same code, so they get the new Summary
> too. The Reports list and the PowerPoint and Excel layouts stay. The prototype is the model for **layout and
> interaction**; where it does less than VMS does today, VMS keeps what it has (section 2.4).
>
> **Checked against** `main` at `004fb2b` (V123 built, V124 a draft). The app was run in Chromium with one invented
> plan (one dream, 3 goals, 5 steps, 12 tasks) in two states: **all on track**, and **late** (2 overdue tasks, 1 blocked
> task, 1 open blocker). The prototype was run beside it, at 1440 × 900 and 390 × 844. "Measured" means there; "code"
> means read in the source. No people were observed.
>
> **Pictures and prototype:** [assets/v125](assets/v125). The names in this copy of the prototype were replaced with
> invented ones, because the repository is public and the original held real work items. Its figures are unchanged.
>
> **Document ID:** BRD_VMS_v125 · **Status:** Built; Khmer review and UAT to do. D-125-1 to D-125-8 are answered with **A** (27 Dec 2026) ·
> **Date:** 27 Dec 2026

---

## 1. Executive Summary

The report has the right figures, but a manager must scroll to find them. At 1440 × 900 the key numbers start 1,093 px
down, below the first screen. V125 puts **the answer, the numbers and the problems on the first screen**, and corrects
three things that can mislead the reader.

| # | Problem found today | What V125 does |
|---|---|---|
| P-1 | The first screen holds two tab bars, a hint, a heading and a comparison box that is off, but no key number (measured) | One line for the scope, one summary card, then the numbers |
| P-2 | The opening sentence reads "3 goals on track, 0 at risk, 0 off track, 0 done" | A headline that says the most important thing: "All 3 goals are on track" or "1 of 3 goals is off track" |
| P-3 | **At risk and Off track have nearly the same red badge** (backgrounds 1.01:1 apart, texts 1.00:1), since V123 changed the blocked colour | At risk is amber, Off track is red, each with its own icon |
| P-4 | **The "Due by" date is a day early in Cambodia.** With the computer in Phnom Penh time the page says "Due by Jan 9, 2027"; in UTC it says Jan 10, which is right | The same, right date everywhere |
| P-5 | **A goal without a target date is always "On track" if nothing is late or blocked.** Its progress is not compared with time (code) | The page says how many goals have no target date |
| P-6 | Every press of **Prepare a report** makes a new report at once: two presses made two equal reports (measured) | A review window first; an existing report in progress is offered again |
| P-7 | Printed, the page takes 3 sheets, with buttons on them and a card cut in two (measured) | A clean print of the report |

**P-4 is also in the prototype:** it was drawn from a screenshot and says "By Jan 8, 2027" for a report of Dec 26. The
right date is Jan 9.

### Before and after

| Top edge, in px from the top of the page | Today, all on track | Today, late | Prototype, without the VMS header | V125 (target) |
|---|---|---|---|---|
| **1440 × 900:** summary card | 545 | 545 | 216 | **at most 300** |
| Key numbers | 1,093 | 1,093 | 358 | **at most 440** |
| Goal health and Needs attention | 786 | 786 | 492 | **at most 580** |
| Goal details | 1,471 | 1,545 | 934 | **at most 1,050**, all on track |
| **390 × 844:** summary card | 731 | 731 | 367 | **at most 460** |
| Key numbers | 1,473 | 1,704 | 566 | **at most 700**, all on track |

| Today | Prototype |
|---|---|
| ![Today](assets/v125/today-desktop.png) | ![Prototype](assets/v125/prototype-desktop.png) |

**The prototype shows only a plan where all is well.** It has no example of a goal at risk, an overdue task or an item
that needs attention, and that is when a report matters most. Section 6 therefore says how those states look. Today's
page in the late state: [today-desktop-late.png](assets/v125/today-desktop-late.png).

**The decision to look at first is D-125-5**, what **Prepare a report** does.

## 2. Project Background

### 2.1 What exists and stays

| Built in | What | In V125 |
|---|---|---|
| V18, V19 | Health rules, key figures, period figures, comparison, filters, Details rows, commentary, files, share links | Stay; the rules are not touched |
| V50 | Opening sentences, scope line with **Change**, briefing order, folded charts, four steps of Prepare a report, items open in a drawer | Stay; order and look change |
| V51 | Finalise check, series, trend, who can see this | Stay as they are |
| V102 | Blocked counts steps too; one rule for the Dashboard and the report | Must hold |
| V120, V121 | The page keeps its content while loading; records open over the page | Must hold |
| V123 | Buttons and chips | Used as they are |

### 2.2 What the request asks for, and where it is answered

| Asked | Today | Requirement |
|---|---|---|
| Header: title, description, clear **Prepare a report** | Exists, and the button twice | FR-125-01 |
| Simpler scope: dream, period, date | One line, then a second tab bar | FR-125-02 to 04 |
| Executive summary with health counts | Plain sentence | FR-125-05 to 08 |
| KPI cards: larger numbers, icons, progress picture | Six tiles, no icons | FR-125-09 to 12 |
| Goal health with coloured badges | Exists; two badges look alike | FR-125-13 to 16 |
| Needs attention with a clear empty state | Plain text when empty | FR-125-17, 18 |
| Simpler comparison | A large box, also when it is off | FR-125-19, 20 |
| Period performance | Exists | FR-125-21 |
| Charts that open | Exists, 5 charts | FR-125-22 |
| Goal details: sort, bars, next action, pages | Exists | FR-125-23 |
| Filter one goal | Missing | FR-125-24 |
| Health definitions | Exists, opens far below the button | FR-125-16 |
| Review before download or print | After a report was made | FR-125-26 to 29 |
| Download as HTML | Missing | FR-125-30 |
| Print or save as PDF | PDF exists; print is poor | FR-125-28, 31 |
| Summary as the default view | Exists | FR-125-04 |
| Map, Timeline, Management Report, Reports | Exists | Stays |

Every figure named in the request is kept: overall progress, active goals, on track, at risk, off track, completed goals,
overdue tasks, blocked tasks, open blockers, due in 14 days, and the five figures of the period.

### 2.3 Where the prototype and the rules of VMS disagree

| Prototype | VMS rule | Answer in V125 |
|---|---|---|
| Own blue `#3658CE`, own background, Inter. Inter has no Khmer letters | The colours of the person's style (D-122-2) | D-125-2 |
| Colour gradient on the summary card | No gradients (DESIGN.md) | A plain light tint |
| "EXECUTIVE SUMMARY" in spaced capitals; text of 11 px | Sentence case; at least 12 px, 13 px in Khmer | DESIGN.md |
| 12 tasks due soon in green | Green means good or done; work that is due is neither | FR-125-10: normal text colour |
| "Active goals 3" only in small text | One of the figures asked for | Under Overall progress, as today |

### 2.4 Where the prototype does less than VMS (keep VMS)

The prototype is one fixed snapshot of December 26. **Copying its code would lose the following**, so it is a model, not a
base to paste in.

| Topic | Prototype | VMS keeps |
|---|---|---|
| Details | Hides the summary and shows the same table of goals (measured) | Every task row, with search, Overdue, Blocked and Due soon |
| Scope | One dream, one period to choose (measured) | All dreams, an area or a dream; seven periods; four more filters |
| Health | On track only | Also At risk, Off track, Done, and Done – open work, each with its reason |
| Overdue and blocked numbers | Plain numbers | Open the list with the same rows |
| Needs attention | Only the empty state | Up to 10 items that open in the drawer |
| Comparison | A box that is off | What changed, and the change beside each number |
| Charts | Progress by goal | Five charts, each also as a table |
| Sorting | Four columns; Health does not sort | Every column with a value |
| Prepare | A short text; no words of the person | Own words, sections, language, finalise, history |
| Files | HTML and print | PDF, PowerPoint, Excel, share link, coach |
| Keyboard and screen reader | Focus is lost after Summary / Details; no state is announced (measured) | Tabs and sorting announced, focus stays |
| Not there at all | – | Blockers without a helper or a step, notes on the figures, Khmer, dark mode, all styles |

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-125-1 | A manager knows how the plan is doing without scrolling | Headline, health counts and key numbers are on the first screen at 1440 × 900 |
| BO-125-2 | A problem cannot be missed | With an off-track goal, the headline says so and Needs attention is on the first screen |
| BO-125-3 | The report does not claim more than it knows | Right dates in every time zone; goals without a target date are named |
| BO-125-4 | Map, Timeline and report are one workspace | Same card, badge, button and spacing rules |
| BO-125-5 | Nothing is lost | Every figure and action of today's page is still there; its tests pass, changed only where a requirement says so |

## 4. Project Scope & Deliverables

### Project Scope

**In scope:** the live Management Report; the Summary inside a saved report, the reader's preview, a shared link and the
coach's view; the review window and print; an HTML file; the opening sentence in all files; all interface styles, light
and dark, English and Khmer.

**Out of scope**

- The rules for health, overdue, blocked and progress, and using worked-out dates in them.
- The Reports list, series, trend, reminders, sharing and the finalise check.
- The layout of the PowerPoint, Excel and PDF files, except their opening sentence.
- New figures and new charts.

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-125-1 | Three corrections: date, badge colours, note on target dates |
| DL-125-2 | New Summary: scope line, summary card, key numbers, health, attention, comparison, period, charts, goal details |
| DL-125-3 | Review window, clean print, HTML file |
| DL-125-4 | DESIGN.md section "Management Report" |
| DL-125-5 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v125.csv`), `docs/UAT_V125.md` |

## 5. Assumptions & Constraints

### Assumptions

- Readers open the report to answer "is it going well, and what needs me?". Not tested with readers.
- "Follow the prototype" means its structure and behaviour, not its missing states and rules.

### Constraints

- The stack does not change; no new library; no migration.
- Two small server changes: the opening sentence (D-125-4) and the HTML file (D-125-6).
- The old look is replaced, not kept beside the new one. New-code coverage at least 80%.
- V125 does not need V124 to be built first.

### 5.1 Decisions for the product owner

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-125-1 | How much to build? | **A.** All, in five building phases. **B.** Only the corrections and the new look (phases 2 and 3). | **A** | **A** (27 Dec 2026) |
| D-125-2 | Which colours and font for the page? | **A.** The person's interface style and font, as on the Map (D-122-2). The default blue, `#2855D9`, is already close. **B.** The prototype's colours and Inter, on this page only. | **A**: with B the report differs from the Map, and Khmer needs a second font | **A** (27 Dec 2026) |
| D-125-3 | In which order do the parts stand? | **A.** The prototype's order; but when something needs attention, that card comes before Goal health, and on a phone before the numbers. **B.** Always the prototype's order. **C.** Today's order (V50) with the new look. | **A**: on a phone the prototype puts Needs attention 1,182 px down | **A** (27 Dec 2026) |
| D-125-4 | Where does the new headline stand? | **A.** On the page and in every file and shared view, from one place on the server. **B.** Only on the page; files keep today's sentence. | **A**: what you read before sending is what the reader gets (V50). Files made later from an old final report get the new sentence too; their figures do not change | **A** (27 Dec 2026) |
| D-125-5 | What does **Prepare a report** do? | **A.** It opens the review window. Nothing is saved yet; there you print, or go on to the four steps of today. **B.** It makes a saved report at once, as today. **C.** As in the prototype: review, then a file straight away; the four steps go. | **A**: the review you ask for, no unwanted reports, and own words and fixed figures stay | **A** (27 Dec 2026) |
| D-125-6 | Is there an HTML file? | **A.** Yes, as a fourth format beside PDF, PowerPoint and Excel, for finalised reports. **B.** No; the share link and the PDF do this. **C.** Yes, straight from the live page. | **A**: it follows the rule of V50 that files come from a checked report. Some mail systems block HTML attachments; PDF stays first | **A** (27 Dec 2026) |
| D-125-7 | Does the report say that goals have no target date? | **A.** Yes, one line in the summary card. **B.** No, as today. | **A**: "All goals are on track" sounds checked against time when it is not | **A** (27 Dec 2026) |
| D-125-8 | Which colours do the health words have? | **A.** Own colours, as in the prototype: On track green, At risk amber, Off track red, Done blue. **B.** At risk and Off track keep the colours of Blocked and Declined. | **A**: with B they look the same (P-3) | **A** (27 Dec 2026) |

## 6. Functional Requirements

Written for the recommended option of every decision.

### 6.1 WP1 Corrections

| ID | Requirement |
|---|---|
| FR-125-35 | The "Due by" date is the report's date plus 14 days, the same in every time zone. |
| FR-125-36 | At risk and Off track have different colours and icons wherever goal health is shown: badges, table, bars and trend. |
| FR-125-37 | When goals that are not done have no target date, the summary card says "2 goals have no target date, so their progress is not checked against time." The owner gets a link to these goals; a reader gets the sentence only. |

### 6.2 WP2 Header, scope and summary card

| ID | Requirement |
|---|---|
| FR-125-01 | The header has the title, one sentence and **Prepare a report**, the only solid button. The hint box with the second button above the summary goes; one quiet line below the report says "Check the report before you share a file or link", with the same action as a text link. |
| FR-125-02 | One line shows the scope: icon, scope name, period, "As of Dec 27, 2026" and **Change**. The date is that of the report, never of the browser. |
| FR-125-03 | **Change** opens today's controls, with all scopes, periods, comparison and **More filters**. Filters in use stay visible as chips that can be removed. Scope, period, filters and view stay in the address. |
| FR-125-04 | **Summary** and **Details** are a two-part switch at the right end of the scope line (full width on a phone). Summary is the default. A saved report keeps its tabs, because it has more of them. |
| FR-125-05 | The summary card has the label "Executive summary", the headline, a line with the other two opening sentences, and the health counts. |
| FR-125-06 | The headline says the first that fits, for the goals in scope that are not done: some off track: "1 of 3 goals is off track", with ", 1 is at risk" when there are any; some at risk: "1 of 3 goals is at risk"; else "All 3 goals are on track". When all are done: "All 3 goals are done". One goal reads "The goal is on track". |
| FR-125-07 | Health counts: On track, At risk, Off track, Done, each a number with a coloured dot and its word. **Done – open work** is shown as a fifth when there is any. The "Goals by health" tile goes, because this replaces it. |
| FR-125-08 | The card has a quiet accent tint. With an off-track goal its edge is red, with one at risk amber; the headline says the same in words. |

### 6.3 WP3 Key numbers, health and attention

| ID | Requirement |
|---|---|
| FR-125-09 | Five cards in one row on a computer: **Overall progress** (wider, with a ring), **Overdue tasks**, **Blocked tasks**, **Open blockers**, **Due in next 14 days**. Each has an icon, a large number and one line below. On a phone Overall progress takes the full width and the others stand in pairs. |
| FR-125-10 | A number is red only for overdue and blocked above zero. Zero and "due soon" have the normal text colour. |
| FR-125-11 | Overdue and Blocked above zero open the list with exactly these rows, as today. Steps held up by a critical blocker stay in the blocked number (V102), and the main kinds of blockers stay under Open blockers. |
| FR-125-12 | When a comparison is on, each card shows its change since then, with an arrow and words. |
| FR-125-13 | **Goal health** lists goals with their reason and a badge of icon and word, worst first. |
| FR-125-14 | It shows at most 5 goals, then **Show all 12 goals**, which leads to Goal details. Today every goal is listed twice on the page. |
| FR-125-15 | With all dreams or a vision area as scope, the name of the dream stands with the reason. |
| FR-125-16 | **Health definitions** opens the five meanings in a window over the page. Its words are the ones of the rules, with the 20 points. |
| FR-125-17 | **Needs attention** shows up to 10 items, most urgent first, with what is wrong, where, and **Open**, which opens the drawer. The first 5 show; **Show all** opens the rest. |
| FR-125-18 | When there is none: a green line with a check, "Nothing needs attention right now." When there are items, the card stands left of Goal health, and on a phone right after the summary card. |
| FR-125-19 | **Compare with** is a small card beside Goal health. With a final report on this scope it offers the choice. Without one there is no box that is off, only: "Finalise a report to see next time what changed." |
| FR-125-20 | When a comparison is on, **What changed** stands right after the summary card, and Compare with moves into its head. |

### 6.4 WP4 Period, charts and goal details

| ID | Requirement |
|---|---|
| FR-125-21 | One card named after the period ("This month · Dec 1 – 27, 2026") with its five figures in one row, two columns on a phone. Progress gained above zero is green. The notes on past periods stay. |
| FR-125-22 | **Charts** is a button in the head of this card. It opens all five charts of today below the figures, each with **Show as table**. Closed at first; the choice is remembered. |
| FR-125-23 | **Goal details** keeps its columns, sorting, pages and phone cards, and shows health as the same badge as above. The head says "3 of 3 goals". |
| FR-125-24 | A **Goal** choice in its head, "All goals" or one goal, narrows this table only; the summary above does not change. It shows from 2 goals on. |
| FR-125-25 | Notices about blockers without a step or a helper stand under the numbers, one line each, and only when there are any. |

### 6.5 WP5 Review, print and files

| ID | Requirement |
|---|---|
| FR-125-26 | **Prepare a report** opens a window over the page, "Review before sharing", with the report as a reader sees it: scope, date, summary, numbers, period and goals. Nothing is saved, and no link is made. |
| FR-125-27 | It offers **Continue** (solid), **Print or save as PDF** and Close. **Continue** makes the report in progress and opens its four steps, as today. |
| FR-125-28 | A print from here says "In progress · figures as of Dec 27, 2026" on each sheet, because its figures are not fixed. |
| FR-125-29 | When a report in progress exists with the same scope, period and filters, the window offers **Continue the one from Dec 20** first, and **Start a new one** second. |
| FR-125-30 | Step 4, Send, and the downloads of a final report also offer **HTML**: one file with everything in it, that opens without a connection, holds no script and loads nothing from elsewhere. It has the chosen sections and language, follows the privacy list of FR-RPT-09, and appears in the download history. |
| FR-125-31 | Printing the page itself gives the report on white: no menus, buttons, tabs or page numbers of the table; all goals; no card cut in two when it fits on a sheet. |

### 6.6 WP6 Other views

| ID | Requirement |
|---|---|
| FR-125-32 | A saved report, Preview as reader, a shared link and the coach's view show the same Summary. The person's own words stay right after the summary card. |
| FR-125-33 | A reader sees only the shared sections. When goal health is not shared, the list of goals, the table and the note on target dates are left out; the headline and the counts stay, as the counts do today. No link leads into the plan. |
| FR-125-34 | On a phone everything stands in one column: summary card, attention (if any), numbers, health, comparison, period, goal cards. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-125-01 | WCAG 2.2 AA. The switch is a tab list with arrow keys, sorting is announced, and focus stays after every change and returns when a window closes. The ring is hidden from screen readers; the number is read. |
| NFR-125-02 | Badge text has 4.5:1 on its tint. The health colours are design tokens with a light, dark and High contrast value; At risk and Off track can be told apart in a grey picture by icon and word. |
| NFR-125-03 | Controls are at least 24 px on a computer and 44 px on a touch screen. (In the prototype every control is under 44 px on a phone, measured.) |
| NFR-125-04 | Changing scope, period or filter keeps the old figures on the page until the new ones are there (V120). |
| NFR-125-05 | English and Khmer, all interface styles, light and dark, from design tokens only. The page never scrolls sideways from 320 px. |
| NFR-125-06 | Text from the plan is escaped in the HTML file; a title such as `<script>` is shown as text. |
| NFR-125-07 | With 100 goals the page is as quick to show as today, and the review window opens within 200 ms from figures already on the page. |

### Business rules

| ID | Rule |
|---|---|
| BR-125-1 | V125 changes how figures are shown, never how they are counted. The page, the files and the Dashboard agree. |
| BR-125-2 | The headline names the worst state first. It never says "all" when one goal is at risk or off track. |
| BR-125-3 | A report is saved only when the person chooses to continue. |
| BR-125-4 | A file that leaves VMS comes from a finalised report. Print shows its state on the paper. |

### Data and API

| Item | Change |
|---|---|
| Database | None. The download history already stores the format as text |
| Opening sentences | First sentence worded as in FR-125-06, in English and Khmer; same field, same three sentences |
| Files | One new address for the HTML file of a saved report, with the limits and access checks of the PDF |
| Page address | Unchanged; old links open the same report |

## 8. User Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-125-01 | At 1440 × 900 I see headline, health counts and all five numbers without scrolling. The top edges meet section 1. | Section 1 |
| AC-125-02 | All goals on track: the headline says so, Needs attention shows its green line, and no number is red. | FR-125-06, 10, 18 |
| AC-125-03 | One goal off track, one at risk: the headline names both, the badges differ in colour and icon, and Needs attention stands first. | FR-125-36, 06, 18 |
| AC-125-04 | With the computer in Phnom Penh, UTC and New York time, a report of Dec 26, 2026 says "By Jan 9, 2027". | FR-125-35 |
| AC-125-05 | Two goals have no target date: the card says so. I give them one, and the line is gone. | FR-125-37 |
| AC-125-06 | I press Prepare a report and close the window: Reports has no new entry. I press Continue: it has one. I press Prepare again: it is offered to me. | FR-125-26 to 29 |
| AC-125-07 | I print from the window: a dream with 3 goals fits on one A4 sheet, without buttons, marked In progress. | FR-125-28 |
| AC-125-08 | I finalise and download HTML, turn the network off and open it: it shows the figures of the PDF. The history lists it. | FR-125-30 |
| AC-125-09 | Numbers on the page, in the PDF, the Excel file and on the Dashboard are the same. | BR-125-1 |
| AC-125-10 | I choose one goal in Goal details: only the table changes. | FR-125-24 |
| AC-125-11 | Details still lists every task, with search and the three quick filters. | Section 2.4 |
| AC-125-12 | I compare with a final report: What changed comes after the summary card, and each number shows its change. | FR-125-12, 20 |
| AC-125-13 | A dream with 12 goals: 5 in Goal health, all 12 in Goal details. | FR-125-14 |
| AC-125-14 | On a phone with a blocked task I read headline and first item that needs attention on the first screen. | FR-125-18, 34 |
| AC-125-15 | A shared link without goal health shows headline and counts, but no goal by name and no link into the plan. | FR-125-33 |
| AC-125-16 | With the keyboard only I change the period, switch to Details and back, sort the table and open the review window. | NFR-125-01 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request, useful alone. No time estimate is given.

| Phase | Work | Requirements | Size |
|---|---|---|---|
| 1 Decide | D-125-1 to D-125-8 | – | Small |
| 2 Corrections | Date, health colours, target dates | FR-125-35 to 37 | Small |
| 3 The new Summary | Scope line, summary card, numbers, health, attention, comparison, period, charts, goal details, DESIGN.md | FR-125-01 to 25, 32 to 34 | Large |
| 4 Review and print | Review window, reports in progress, print | FR-125-26 to 29, 31 | Medium |
| 5 HTML file and finish | HTML file, Khmer, all styles, documents | FR-125-30, NFR | Medium |

Phase 2 can be built before the other decisions are made; it needs only D-125-7 and D-125-8.

### Tests to add

- Unit: "Due by" in three time zones and over a change to summer time; the headline for every mix of health, in English
  and Khmer; the order of cards with and without items; a report in progress found by scope, period and filters.
- Server: the sentence is the same on the page, in PDF, deck and HTML; plan text is escaped; only the owner gets the file.
- Browser: AC-125-01, 03, 04, 06, 07, 14 and 16, axe, all styles.
- `ManagementReportPage.test.tsx`, `SavedReportPage.test.tsx`, `SharedReportPage.test.tsx`,
  `CoachSharedReportPage.test.tsx`, `ManagementReportFlowTests`, `oneTruthV102` and `keepContentV120` stay green, changed
  only where the order or a text changes by a requirement.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| The good look hides bad news | FR-125-06, 08 and 18, BR-125-2; every test runs with a late plan too |
| The same Summary is used in five places | Section 6.6; a shared report is tested for what it must not show |
| An extra window before Prepare feels slower | It opens from figures already loaded; Continue has the focus |
| An HTML file is forwarded and cannot be stopped | Only from final reports, with the note that a share link can be stopped |
| People miss "Goals by health" | The counts stand higher and larger |
| V124 changes shared parts at the same time | Only the tab bar and buttons are shared, and V125 does not change them |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-125-1 to D-125-8; accepts each phase |
| A manager, sponsor or mentor | Reads a report and says in one sentence how the plan is doing |
| Khmer editor | Checks the headline in all its forms, and the other new texts |
| Developer (Claude Code) | Builds the phases, tests and documentation |

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | | |
