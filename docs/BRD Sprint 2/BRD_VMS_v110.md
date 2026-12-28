# Business Requirements Document

> **Document note:** BRD **V110.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to
> V71.0.0 to [V102.0.0](BRD_VMS_v102.md). Everything in those documents stays in force
> unless a requirement below changes it. V110 improves **looking back and sharing**: the reviews, the insights, the
> reports, the page that a reader of a shared report sees, and Import / Export. It does not remove a feature, a field or
> any data.
>
> **Source:** the product owner's request of 24 Dec 2026: "Write new BRD 110 for implement UX/UI current System save to
> directory docs/ BRD Sprint2/".
>
> **How the request was read:** the request names no part of the system. **The coordinator of the work chose this scope,
> not the product owner:** the pages for looking back and sharing, which V94 to V102 hardly touch. V109, written at the
> same time, covers partners, helpers, Who can help, the Communication builder and follow-ups; V110 leaves those out.
> V103 to V108 are other draft documents of the same days; section 4 says where they meet V110. **V108 covers nearly the same
> pages.** Its section 6.6 lists what both need. It recommends that V110 holds those requirements and V108 adds the
> rest. The product owner chose this on 25 Dec 2026 (D-108-2, option A).
>
> **Checked against** `main` at `656531a8` (V98 to V101 merged), by **reading the code** of the pages, their components and
> the server parts behind them. The app was not run in a browser for this document, and nobody was interviewed. So there are no measured
> pixels, times or user figures here; what a person sees is worked out from the code. Files and lines are given, so that
> each finding can be checked.
>
> **Document ID:** BRD_VMS_v110 · **Status:** Draft. Decisions D-110-1 to D-110-6 are
> **answered: option A for each** (25 Dec 2026). **Built** on 27 Dec 2026 at the product owner's request, all phases; Khmer
> review and [UAT](../UAT_V110.md) to do. Where V108 had already built or changed a part, the changelog says so · **Date:** 24 Dec 2026,
> updated 25 Dec 2026

---

## 1. Executive Summary

| # | Problem found | What V110 does |
|---|---|---|
| P-1 | **Choosing a file imports it at once.** There is no look at what will be added, no question and no Undo. Everything is added as new, so choosing the same file twice gives the plan twice | First a check that writes nothing, then one button, then Undo |
| P-2 | **Links lead to the wrong place.** "Start review" on Today opens the list of past reviews, not the weekly review. Each lesson in Insights links to a whole list, not to its own review or obstacle | Each link opens the thing it names |
| P-3 | **The reader of a shared report can be told something untrue.** Any failure, also no connection, shows "This report is no longer shared." | That sentence only when it is true; otherwise the reason and **Try again** |
| P-4 | **A share link is easy to lose.** It is shown only once, but Esc or a click outside closes the window. When copying fails, nothing says so. **Stop** ends a link at once, without a question, for good | The window waits; a failed copy is said; Stop asks first |
| P-5 | **Finishing a review ends in silence**, and the button says "Write this week's review" even when that week's review is finished, or when another week is shown | A short closing screen; a button that says what it will do |
| P-6 | **Files of a report can be had in three places with different rules.** Sections chosen in one place are not used in the other two until the page is loaded again | One place, one choice |

**P-1 has the largest effect on a person's plan; P-2 to P-4 are small corrections.**

### Before and after

| | Today | After |
|---|---|---|
| Steps between choosing a file and records in the plan | 0 | **1: look, then press** |
| Taking back an import | Archive the new vision areas, obstacles and helpers by hand, or ask an admin for the copy | **1 press** |
| "Start review" on Today opens | Past reviews | **This week's review** |
| A lesson in Insights opens | The full list | **Its review or obstacle** |
| A shared report without a connection | "This report is no longer shared." | **"You are offline."** and **Try again** |
| Places with download buttons on a saved report | 3 | **1, and the steps panel leads there** |

"After" is what the requirements ask for. It was not tried in the browser.

**About the order of work.** V102 advises not to write another BRD before the open phases of V98 to V102 are in use.
That advice is still good. V110 is written because the product owner asked for it. Since then most of
those phases were built. It is recommended to finish V102 phase 3 first; see section 9.

## 2. Project Background

Paths below start at `frontend/src/`, unless they start with `backend/`. Numbers after the colon are lines.

### 2.1 Import and export

| Found | Where |
|---|---|
| The button says **Choose workbook**. As soon as a file is chosen, it is sent and imported | `pages/ImportExportPage.tsx:44-52`, `:70-72` |
| The page says that import will "recreate" the plan in the file. It does not say that everything is added as **new**. The User Guide does | `pages/ImportExportPage.tsx:68`; `docs/USER_GUIDE.md:949-950` |
| The server creates every row as a new record and does not compare with what is there | `backend/src/main/java/com/visionmapping/excel/HierarchyImport.java:110-145` |
| A copy of the data is made before the import. To go back to it, the person must "ask an admin" | `pages/ImportExportPage.tsx:115-118` |
| Each skipped row is a red box of its own, with no limit. One sheet can hold 5,000 rows | `pages/ImportExportPage.tsx:129-134`; `backend/src/main/java/com/visionmapping/excel/ExcelService.java:99` |
| When a second import fails, the summary of the first stays below the error | `pages/ImportExportPage.tsx:51-55` |
| Export promises "all current Vision Mapping data". Archived plan records are left out, and partners, messages and reviews cannot be imported again. Only the Instructions sheet inside the file says the second | `pages/ImportExportPage.tsx:78`; `ExcelService.java:189-240`, `:285` |

The server checks well: it refuses macros and oversized files, and names each skipped row. The person just learns all this
after the plan has changed.

### 2.2 Links that lead elsewhere

| Link | Leads to | Where |
|---|---|---|
| Today: "Your weekly review is due" → **Start review** | `/reviews`, which opens Past reviews (as V81 decided for that address) | `pages/TodayPage.tsx:254-257`; `pages/ReviewsPage.tsx:40-41` |
| Dashboard, Reviews tab: "Your first one takes five minutes." | The same: an empty list | `components/dashboard/InsightTabs.tsx:84` |
| Insights: "Weekly review" on a lesson | `/reviews`, the list of all reviews | `pages/InsightsPage.tsx:38-40` |
| Insights: "Obstacle: …" on a lesson | `/obstacles`, the list of all obstacles | `pages/InsightsPage.tsx:38-40` |

The server already sends the number of the review or obstacle with each lesson (`InsightResponse.java`, `sourceId`), and
the Obstacles page can already open one record by its address (`pages/ObstaclesPage.tsx:162-178`). The page of insights
does not use them. A comment there says that "every card links back to its source record" (`InsightsPage.tsx:49-52`).

### 2.3 What the reader of a shared report sees

| Found | Where |
|---|---|
| Every failure to load leads to "This report is no longer shared.", also no connection, a server error, or too many requests | `pages/SharedReportPage.tsx:32-34`, `:56`; the server's own text for too many requests is in `RequestRateLimiter.java:38` |
| The page uses the language stored in the reader's browser, and English when there is none. The server sends the language of the report, but the page does not use it, and there is nothing to change it | `i18n/translate.ts:7-20`; `SharedReportResponse.java`; `pages/SharedReportPage.tsx` |
| In a Khmer report the opening sentences are Khmer, and the PDF too. The headings around them are English for a new reader | `ReportShareService.java:144-145`, `:200` |
| The day on which the link ends stands at the very bottom | `components/report/SharedReportView.tsx:62-66` |

### 2.4 Making, copying and stopping a link

- The new link is shown once: "For your security it is not shown again." The window closes on Esc and on a click outside,
  before and after copying (`components/report/ReportShareCard.tsx:165`, `:170`).
- When the browser refuses to copy, the code only takes the word "Copied." away. No message follows (`:114-121`).
- **Stop** acts at once (`:104-112`, `:155`). A stopped link cannot be opened again; a new one has another address.
- The page says before the link is made that it can be copied only once (`:198`). That is good and stays.

### 2.5 Reviews

| Found | Where |
|---|---|
| **Finish review** closes the window. No message follows. The monthly review shows "Review finished" only when a dream is to be revised or something was chosen to streamline | `components/reviews/GuidedWeeklyReview.tsx:138-139`; `useGuidedReviews.tsx:67-70`; `GuidedMonthlyReview.tsx:150-154` |
| The same after **Save and finish later** | the same lines |
| The button always says "Write this week's review" and "Write this month's review", whatever week or month is shown, and also when its review is finished. Then an empty second review opens, because only an **unfinished** one is looked up | `components/growth/WeeklySummaryPanel.tsx:218`; `MonthlySummaryPanel.tsx:113`; `components/reviews/weeklyReviewModel.ts:195-198` |
| **Next week** and **Next month** have no end; reviews of weeks to come can be started | `WeeklySummaryPanel.tsx:210`; `MonthlySummaryPanel.tsx:67` |
| Esc in a half-written guided review asks first. A reload or Back does not ask, and no draft is kept | `GuidedWeeklyReview.tsx:168-174`; no use of `useFormDraft` or `useUnsavedChangesPrompt` in `components/reviews` |
| On Past reviews all filters are open on a computer, and search and filters are lost on leaving. The Status column says ACTIVE for a finished review | `pages/ReviewsHistoryPage.tsx:406-435`, `:109-114`, `:267-269` |

### 2.6 Insights and reports

| Found | Where |
|---|---|
| Insights has a search but no filter by kind and no number of results; the search is lost on leaving; a failed load has no **Try again** | `pages/InsightsPage.tsx:56`, `:81-94` |
| An older answer can replace a newer one when somebody types on, because nothing drops it | `pages/InsightsPage.tsx:62-74` |
| A saved report offers PDF, PowerPoint and Excel in the steps panel, in the **Export** tab and in the **Sharing** tab | `components/report/PrepareReportPanel.tsx:108-115`; `ReportExportTab.tsx:114-163`; `WhoCanSeeThisPanel.tsx:62-71` |
| For a report in progress the steps panel says "Finalise first", while the Export tab gives the file at once, marked DRAFT | `pages/SavedReportPage.tsx:341-348`, `:685` |
| Sections chosen in the Export tab are sent to the server, but the page keeps the old ones. The other two places then send the **old** sections, and the Export tab shows the old ones when it is opened again. When storing them fails, nothing says so | `pages/SavedReportPage.tsx:284-287`, `:329`, `:680` |
| The Reports tab shows a card for **every** series, also of one report, above the list with the same reports | `pages/SavedReportsPage.tsx:224-237`; `SavedReportService.java:532-546` |
| More than one solid blue button: three in the Export tab, two in the Sharing tab of a final report for a person with a coach, one in the heading of Reports with one more for each card in progress | `ReportExportTab.tsx:122`, `:144`, `:158`; `ReportShareCard.tsx:131` with `ReportCoachShareCard.tsx:85`; `SavedReportsPage.tsx:100`, `:207` |

DESIGN.md allows one solid button on a page. The browser test for that rule (`frontend/e2e/primaryActionV78.e2e.ts`)
checks Insights, but not Reports, a saved report or Import / Export.

### 2.7 Small mistakes

| ID | Found | Where |
|---|---|---|
| S-1 | "Due by" in the report is **one day early** for everybody east of London, so also in Cambodia: 14 days after 24 Dec is shown as 6 Jan, not 7 Jan. The day is turned into world time before it is shown. (The calculation was run on its own with the time zone of Phnom Penh.) | `components/report/ReportSummary.tsx:115-116`, `:205` |
| S-2 | For the same reason the name of an exported file carries yesterday's date before 7 a.m. in Cambodia, and so does the day named when a link is made | `pages/ImportExportPage.tsx:34`; `ReportShareCard.tsx:33-37` |
| S-3 | Dates and months as computers write them: "Weekly review: week of 2026-12-21", "Monthly review: 2026-12", "Week of 2026-12-21 to …", "was due 2026-12-18" | `GuidedWeeklyReview.tsx:194`; `GuidedMonthlyReview.tsx:223`; `WeeklySummaryPanel.tsx:207`; `MonthlySummaryPanel.tsx:65`; `WeeklyReviewSections.tsx:133`; `ReportDetailsTab.tsx:111` |
| S-4 | The monthly summary shows the status of a goal as the code stores it: "IN_PROGRESS" | `MonthlySummaryPanel.tsx:92` |
| S-5 | Texts that stay English in Khmer: two hints, the heading of the questions and the window title on Past reviews; "Selected:" on Import / Export | `ReviewsHistoryPage.tsx:329`, `:351`, `:382`, `:397`; `ImportExportPage.tsx:74` |

"(s)" as in "3 report(s)" also stands on these pages. V102 (FR-102-24) already asks for its correction everywhere.

### Strengths (keep)

- The guided reviews: one section at a time, filled from the plan, with "Save and finish later".
- The four steps of Prepare a report, and the preview that shows what the reader will see.
- The warning before a report with open links is archived.
- Words of a report save themselves, and a failed save says so with **Try again**.
- "Nothing you already have is changed" is true for the import, and a copy is made first.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-110-1 | Nobody imports by accident | No record is written before the person has seen the numbers and pressed the button |
| BO-110-2 | A wrong import costs one press | Undo archives 100% of the records it added, and no other |
| BO-110-3 | A link opens what it names | Every link in section 2.2 opens the named review or obstacle |
| BO-110-4 | A reader is never told something untrue | "No longer shared" shows only when the server says so |
| BO-110-5 | A review has a clear end | After each finished review the person sees that it was saved and what comes next |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**

- Import / Export.
- Weekly and monthly review, Past reviews, and the links to them on Today and the Dashboard.
- Insights.
- Reports, a saved report with its tabs, the shared report page, and S-1 to S-5.

**Out of scope**

- Partners, helpers, Who can help, Communication builder and follow-ups (the scope of V109).
- What a review asks, and the rules of the diligence checkup.
- Which figures a report has and how "off track" is decided (V102, WP2).
- How the files themselves look (Excel, PowerPoint, PDF).
- The shared page of a plan (`/shared/…`) and the coaching area.
- Names of browser tabs, the skip link and the focus (V101), Undo for a change of status (V100), Restore (V102).

**Where the other drafts meet V110**

| Draft | Meets V110 at | Who does what |
|---|---|---|
| V103, lists and boards; V105, look and settings | Nothing, or only the look | – |
| V104, coach and admin | A shared report as the **coach** sees it | V104. V110 changes only the participant's side: sharing with the coach, and the public page |
| V106, getting help | "Follow up with …" in the weekly review; the import accepts one more status | V106. V110 leaves that link and the statuses alone |
| V107, learning and growth | Links from the summaries to the growth logs | Left out by both. V107 points to V108 for it |
| V108, looking back and keeping | Import check and Undo, the end of a review, links from Insights, the shared report, stopping a link, Past reviews and Reports (its section 6.6) | Each is built **once**. V110 holds them, V108 adds the rest (D-108-2, option A, chosen on 25 Dec 2026). V110 is written that way |
| V108, D-108-7 | FR-110-08: V110 only tells that vision areas with the same name exist. V108 finds every row that is already in the plan and offers to leave it out | If D-108-7 is answered with A, the V108 rule takes the place of FR-110-08. If with B, FR-110-08 stays (open) |

### Project Deliverables

| ID | Deliverable |
|---|---|
| DL-110-1 | Import with a check first and Undo after |
| DL-110-2 | Links that open the named record |
| DL-110-3 | A shared report page with honest messages, in the language of the report |
| DL-110-4 | Reviews with a clear start and end; Past reviews and Insights with the toolbar of V98 |
| DL-110-5 | One place to share and download a report |
| DL-110-6 | Tests, CHANGELOG, API and User Guide, Khmer drafts (`docs/km-review-v110.csv`), `docs/UAT_V110.md` |

## 5. Assumptions & Constraints

### Assumptions

- Some people choose a file to see what is in it, or choose the wrong one. How often was not measured.
- Readers of shared reports often have no account and never chose a language in VMS.

### Constraints

- The stack does not change. **No new library and no migration.** Two new calls on the server, both for the import.
- Existing addresses go on working: `/reviews`, `/reviews/history?type=…`, `/vision-map/reports/…?tab=export` and
  `?tab=sharing`, and every share link that is open.
- The rules for sharing do not change: only final reports, chosen sections, 7, 30 or 90 days, shown once.
- The import stays limited for each account, and refuses the same files as today.
- New-code coverage at least 80%.

### 5.3 Decisions for the product owner

**The product owner chose option A for every decision on 25 Dec 2026.** Building has not been approved yet. The
requirements in section 6 are written for option A.

| ID | Question | Options | Recommended | Answer |
|---|---|---|---|---|
| D-110-1 | How much of this to build? | **A.** All, in four building phases. **B.** Only the corrections (phase 2) and the import (phase 3). | **A**. With little time, **B**: it covers P-1 to P-4 | **A** (recommended; chosen by the product owner) |
| D-110-2 | What stands between choosing a file and the import? | **A.** VMS checks the file, shows what will be added and what will be skipped, and waits for the button. Undo after it. **B.** Only a question: "Import plan.xlsx?" | **A**: only the numbers show that it is the wrong file, or the same file again. **B** is less work | **A** (recommended; chosen by the product owner) |
| D-110-3 | In which language does a shared report open? | **A.** In the language of the report, with English and Khmer to choose on the page. **B.** As today, in the language of the reader's browser storage. | **A**: the sender knows the reader | **A** (recommended; chosen by the product owner) |
| D-110-4 | What happens when the review of a week or month is already finished? | **A.** The button opens it; **Write another** stands beside it as a small link. **B.** Always a new one, as today. | **A**: a second one is seldom meant. It stays possible, because a dream can have a review of its own | **A** (recommended; chosen by the product owner) |
| D-110-5 | Where are files and links of a report? | **A.** One tab, **Share and download**, in place of Export and Sharing. **B.** Both tabs stay; the download buttons in Sharing go. | **A**: one place and one choice of sections. It changes tabs that V50 and V51 set up, so it needs the product owner's word | **A** (recommended; chosen by the product owner) |
| D-110-6 | When does a series of reports get a card? | **A.** From two reports on. **B.** Always, as V51 has it. | **A**: a series of one shows the same report twice | **A** (recommended; chosen by the product owner) |

## 6. Functional Requirements

### 6.1 WP1 Links open what they name

| ID | Requirement |
|---|---|
| FR-110-01 | **Start review** in the notice on Today opens the weekly review page of the present week. |
| FR-110-02 | "Your first one takes five minutes." on the Dashboard opens the same page. |
| FR-110-03 | In Insights, a lesson from a review opens that review: a weekly or monthly one in its guided review, another one in its form. |
| FR-110-04 | In Insights, a lesson from an obstacle opens that obstacle. |
| FR-110-05 | When the review or obstacle is not there any more, its list opens and says so. The address `/reviews` alone still opens Past reviews. |

### 6.2 WP2 Import and export

| ID | Requirement |
|---|---|
| FR-110-06 | Choosing a file only checks it. The check writes nothing to the plan and makes no copy. |
| FR-110-07 | The result shows how many records of each kind will be added, how many rows will be skipped and why, and the sentence "Everything is added as new. Nothing you already have is changed." |
| FR-110-08 | When vision areas in the file have the same name as active ones in the plan, VMS says how many, and that importing adds them a second time. It does not forbid it. |
| FR-110-09 | One solid button names the outcome, such as **Add 46 records**; **Cancel** stands beside it. When nothing can be added there is no such button, only the reasons and **Choose another file**. |
| FR-110-10 | After the import the summary has **Undo** and **Open the Vision Map**. Undo archives exactly the records that were added. It is offered until the person leaves the page. When something was added under them since, VMS says how much would go too, and asks first. |
| FR-110-11 | Skipped rows are one list with the first 10 and **Show all**. Choosing another file takes the old result away. |
| FR-110-12 | Beside Import stands which kinds are read. Beside Export stands that archived plan records are not in the file, and that partners, messages, reviews and progress notes in it are for reading only. |
| FR-110-13 | A failed check or import shows its reason in the Import card, with **Try again** for the same file. |

### 6.3 WP3 The shared report page

| ID | Requirement |
|---|---|
| FR-110-14 | "This report is no longer shared." shows only when the server answers that there is no such open link. It still does not say whether the link ended, was stopped or never existed. |
| FR-110-15 | No connection, too many requests and a server error each have their own sentence and **Try again**. |
| FR-110-16 | The page opens in the language of the report. **English** and **ខ្មែរ** at the top change the page and the PDF. The words the sender wrote are not translated. The choice does not change the language of an account in the same browser. |
| FR-110-17 | Below the title stands "Read only · this link works until Jan 23, 2027". The line at the bottom goes. |

### 6.4 WP4 Reviews

| ID | Requirement |
|---|---|
| FR-110-18 | **Finish review** always ends with a short screen: "Review finished", the top 3 for next week or the decisions on the dreams, and one solid button **Done**. What the monthly review offers there today, revise and streamline, stays. |
| FR-110-19 | After **Save and finish later** a message says that it is saved, and where to continue. |
| FR-110-20 | The button names the week or month shown, and what it does, such as **Write the review of 21 to 27 Dec**: **Write** when there is none, **Continue** for an unfinished one, **Open** for a finished one. It waits until VMS knows which reviews exist. For a finished one, **Write another** stands beside it (D-110-4). |
| FR-110-21 | **Next week** and **Next month** are off at the present week and month. |
| FR-110-22 | Unsaved answers in a guided review, and in the form for daily and quarterly reviews, survive a reload and Back, with the bar and the rules of V98 (FR-98-14 to FR-98-18). |
| FR-110-23 | Past reviews uses the toolbar and the list memory of V98 (FR-98-01 to FR-98-11). Status says Finished, Unfinished or Archived. |
| FR-110-24 | On a phone a past review is one card: kind and day, state, and the first line of its summary. |

### 6.5 WP5 Insights

| ID | Requirement |
|---|---|
| FR-110-25 | Insights uses the same toolbar and memory: search, a filter for the three kinds (lesson, root cause, other ways), and the number of results. |
| FR-110-26 | A failed load has **Try again**. An older answer never replaces a newer one. |

### 6.6 WP6 Reports

| ID | Requirement |
|---|---|
| FR-110-27 | A saved report has one tab **Share and download** with three parts: files, share links, my coach. The old addresses of Export and Sharing open it, and the steps panel leads to it (D-110-5). |
| FR-110-28 | The sections and the language chosen there count for every file from then on, without loading the page again. When the choice cannot be stored, VMS says so. |
| FR-110-29 | For a report in progress the tab offers **Download a draft copy**, marked DRAFT as today, and **Finalise** for links and the coach. The steps panel says the same. |
| FR-110-30 | The window with a new link closes only with **Done**. Esc and a click outside do nothing there until the link was copied. |
| FR-110-31 | When copying fails, the window says so, selects the link and asks the person to copy it by hand. |
| FR-110-32 | **Stop** asks first: "People with this link lose access at once. It cannot be opened again." It names the day the link was made and its views. |
| FR-110-33 | The Reports tab uses the toolbar and memory of V98. Cards show only for series of two or more reports (D-110-6); a report in progress stays easy to continue from its row. |
| FR-110-34 | Reports, each tab of a saved report, and Import / Export have at most one solid button, counted with the heading. The browser test for this rule covers them. |

### 6.7 WP7 Small mistakes

| ID | Requirement |
|---|---|
| FR-110-35 | "Due by", the name of an exported file and the last day of a link use the person's own day (S-1, S-2). |
| FR-110-36 | Titles and sentences on these pages show dates in the form of V102 (FR-102-25), months as "December 2026", and a status in words (S-3, S-4). |
| FR-110-37 | The texts of S-5 exist in Khmer. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-110-01 | The check of a file and the import read it with the same rules. For the same file and an unchanged plan they give the same numbers. |
| NFR-110-02 | Undo of an import is saved completely or not at all. |
| NFR-110-03 | A person can undo only an import of their own. A test signs in as a second person and is refused. |
| NFR-110-04 | The check has the same limits for size, sheets, rows and macros as the import, and a limit for each account. |
| NFR-110-05 | The shared page stays out of search engines, sends its address to nobody, and names no reason that would reveal whether a link existed. |
| NFR-110-06 | WCAG 2.2 AA: results, failures and "Review finished" are read out; the focus goes to the closing screen of a review. |
| NFR-110-07 | Light and dark mode and all three interface styles follow DESIGN.md. No page scrolls sideways from 360 px. |
| NFR-110-08 | All new texts exist in English and as Khmer drafts for review. |

### Business rules

| ID | Rule |
|---|---|
| BR-110-1 | A file never changes the plan before the person has seen what it will do. |
| BR-110-2 | Undo of an import archives; it never deletes. What it archived can be restored. |
| BR-110-3 | A message to a reader says only what VMS knows. |
| BR-110-4 | Private reflections never appear on these pages beyond what stands there today. |

### Data and API

| Item | Change |
|---|---|
| Database | None |
| Server, new calls | `POST /api/excel/check`: the counts, reasons and warnings of a file, without writing. `POST /api/excel/import/undo`: archives the records of one import |
| Server, existing call | The answer of `POST /api/excel/import` also names what it added, as a new optional field, so that Undo can find it. The present fields stay |
| Browser | The pages in section 2; the review page gets an address that opens one review |
| Baselines | `openapi.json` and the contract snapshot are made again |

Archiving a vision area takes its dreams, goals, steps and tasks along (V102), but not the obstacles and helpers of the
file. Undo must therefore name those as well.

### Example: import

> **plan-2026.xlsx**
> Will be added: 3 vision areas, 4 dreams, 9 goals, 12 steps, 18 tasks.
> 2 rows will be skipped. **Show why**
> 3 vision areas have the same name as one you have. Importing adds them a second time.
> Everything is added as new. Nothing you already have is changed.
> **[Add 46 records]** [Cancel]

The numbers are an example.

## 8. User Acceptance Criteria

| ID | Criterion | Covers |
|---|---|---|
| AC-110-01 | On Today I press Start review and am on this week's review. The same from the Dashboard. | FR-110-01, 02 |
| AC-110-02 | In Insights I press the source of a lesson: that review or that obstacle opens. | FR-110-03, 04 |
| AC-110-03 | When it was archived meanwhile, I am told so. `/reviews` still shows my past reviews. | FR-110-05 |
| AC-110-04 | I choose a file and press Cancel: my plan is as before. | FR-110-06 |
| AC-110-05 | I read what will be added and skipped before I press, and the summary afterwards says the same numbers. | FR-110-07 |
| AC-110-06 | I choose the same file a second time: I am told that its vision areas are there already. | FR-110-08 |
| AC-110-07 | A file with nothing to add offers no Add button and says why. | FR-110-09 |
| AC-110-08 | I press Undo after an import: everything it added is archived, obstacles and helpers too, and nothing else. If I added a goal under it meanwhile, I am asked first. | FR-110-10 |
| AC-110-09 | A file with 200 bad rows shows 10 and Show all. A new file takes the old result away. | FR-110-11 |
| AC-110-10 | Before I export I can read that archived records are not in the file. | FR-110-12 |
| AC-110-11 | When the check or the import fails, I read why in the Import card and can try the same file again. | FR-110-13 |
| AC-110-12 | I open a share link without a connection: I am told that I am offline. With the connection back, Try again opens the report. | FR-110-15 |
| AC-110-13 | A stopped, an ended and an invented link all show the same sentence. | FR-110-14 |
| AC-110-14 | A Khmer report opens in Khmer in a new browser. I choose English: the page and the PDF are English, and the sender's words stay as written. | FR-110-16 |
| AC-110-15 | I see below the title until when the link works. | FR-110-17 |
| AC-110-16 | After Finish review I see "Review finished" and my top 3 or my decisions. After Save and finish later I read where to go on. | FR-110-18, 19 |
| AC-110-17 | For a week with a finished review the button opens it. For an earlier week the button names that week. | FR-110-20 |
| AC-110-18 | I cannot go to a week or month that has not begun. | FR-110-21 |
| AC-110-19 | I reload in the middle of a review: my answers are offered back. | FR-110-22 |
| AC-110-20 | I filter Past reviews, open Today and press Back: the filter is there. No review is called Active. | FR-110-23 |
| AC-110-21 | On my phone I read kind, day, state and first line of each past review without a table. | FR-110-24 |
| AC-110-22 | In Insights I show only root causes, see how many there are, and find the same list after Back. When loading fails, I can try again. | FR-110-25, 26 |
| AC-110-23 | On a saved report I find files, links and my coach in one tab, also from an old address of Export or Sharing. | FR-110-27 |
| AC-110-24 | I leave out Blockers and download a PDF. I open the Summary, come back and download again: both files leave it out. | FR-110-28 |
| AC-110-25 | From a report in progress I get a file marked DRAFT without finalising, wherever I start. | FR-110-29 |
| AC-110-26 | I make a link and press Esc: the link is still there. When copying is blocked, I am told, and the link is selected. | FR-110-30, 31 |
| AC-110-27 | I press Stop and am asked first. After Cancel the link still works. | FR-110-32 |
| AC-110-28 | A single report stands once on the Reports tab. A series of two has a card with its trend. My filter is there after Back. | FR-110-33 |
| AC-110-29 | On each of these pages I count at most one solid blue button. | FR-110-34 |
| AC-110-30 | In Cambodia on 24 Dec the report says "Due by Jan 7, 2027", and a file exported at 6 a.m. carries today's date. | FR-110-35 |
| AC-110-31 | I never read "2026-12" or "IN_PROGRESS" on these pages. | FR-110-36 |
| AC-110-32 | In Khmer the form on Past reviews and the Import page have no English sentence. | FR-110-37 |

## 9. Project Timeline and Deliverables

### Project Timeline

Each phase is one pull request and ends with a stop for the product owner. Nothing starts before the product owner approves building.

| Phase | Work | Size |
|---|---|---|
| 1 Decide | D-110-1 to D-110-6: answered, option A | – |
| 2 True and in the right place | WP1; FR-110-14, 15, 17; FR-110-21; FR-110-28; FR-110-30 to 32; WP7 | Small, browser only |
| 3 Import | WP2 | Medium, with two calls on the server |
| 4 Reviews and Insights | The rest of WP4; WP5 | Medium |
| 5 Reports and their readers | FR-110-16; the rest of WP6 | Medium |

### Order with the open phases of V102

On `main` at `656531a8`, V97 to V101 and V102 phase 2 are built. V102 phase 3 is built in an open pull request (#88).
V102 phase 4 is not built. V102.1 (show and hide) was merged after this check. This table places V110 among the rest. It is
a recommendation; the place among V103 to V109 is for the product owner. The shared requirements begin in phase 2; V110 holds them (D-108-2, option A).

| Order | Build | Why |
|---|---|---|
| 1 | V102 phase 3 | Finish what was begun. It changes some of the same files, and V110 uses its dates and rules |
| 2 | **V110 phase 2** | Small, and it stops wrong messages and lost links |
| 3 | **V110 phase 3** (import), with D-108-7 answered | It needs only V102 phase 2, which is built |
| 4 | V102 phase 4 (Dashboard) | As V102 has it |
| 5 | **V110 phases 4 and 5** | They reuse the toolbar and the drafts of V98, which are built |

### Where the work goes

| Phase | Files |
|---|---|
| 2 | `TodayPage.tsx`, `InsightTabs.tsx`, `InsightsPage.tsx`, `ReviewsHistoryPage.tsx` (open one review by its address), `SharedReportPage.tsx`, `SharedReportView.tsx`, `ReportShareCard.tsx`, `SavedReportPage.tsx`, `ReportSummary.tsx`, the two summary panels, `i18n/km.ts` |
| 3 | `ImportExportPage.tsx`, `api/excelApi.ts`; `ExcelController`, `ExcelService`, `HierarchyImport`, `ExcelImportSummaryResponse`; the archive methods of V102 |
| 4 | `components/reviews/*`, `ReviewsPage.tsx`, `ReviewsHistoryPage.tsx`, `InsightsPage.tsx`; `useListAddress.ts`, `FilterPanel.tsx` and `useFormDraft.ts` as they are |
| 5 | `SharedReportPage.tsx`, `components/report/*`, `SavedReportPage.tsx`, `SavedReportsPage.tsx`; `frontend/e2e/primaryActionV78.e2e.ts` |

### Tests to add

- Backend: the check writes nothing; check and import give the same numbers; Undo takes back all kinds, only its own
  records, all or nothing; a second person is refused; the limits.
- Unit: each kind of failure on the shared page; the review button for each state; sections used by every download after a
  change; a refused copy; "Due by" and file names in a time zone east and one west of London.
- Browser: import, Cancel, import, Undo; each link of section 2.2; a Khmer shared report in a new browser; a reload in a
  review; solid buttons on the pages of FR-110-34.
- `ExcelImportFlowTests`, `ExcelSecurityFlowTests` and `reviews.e2e.ts` must still pass; the last one expects the
  present button names and is updated.

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| The check says one thing and the import does another | One set of rules for both (NFR-110-01), with a test on the same files |
| Undo of an import takes away later work | It asks first when something was added under it (FR-110-10), and only archives |
| A share link is left open in a window that does not close | Only the window with a new link waits, and **Done** is in view |
| People look for the Export tab | Old addresses and the steps panel lead to the new tab; the User Guide shows it |
| A clearer message on the shared page helps somebody guess links | "No longer shared" stays the same for every unknown link (NFR-110-05) |
| V108 and V110 ask for the same thing in two ways | D-108-2 is answered: V110 holds what is shared; section 4 says what is shared |
| V102 to V108 change some of the same files | Order in section 9; `main` is merged before each phase (CLAUDE.md) |
| Findings come from reading, not from using the app | Phase 2 begins by trying each finding in the browser; one that does not hold is struck out |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Confirms or changes the scope; answers D-110-1 to D-110-6; accepts each phase |
| UAT testers | One person who writes reviews every week; one who sends reports; one reader without an account |
| Khmer reviewer | Checks the new texts, and a Khmer report as a reader sees it |
| Developer (Claude Code) | Builds the phases, tests and documentation |

### Other candidates considered for V110

| Candidate | Why not now |
|---|---|
| Import that updates existing records | It needs rules for what wins; a wrong rule overwrites work. Adding as new is safe |
| Importing partners, messages and reviews | A feature, not a UX change; ask first who needs it |
| Import through the batch engine of V90, with progress and Retry failed | Proposed there as an open question; worth it only for very large files |
| Restoring the server's copy without an admin | Undo covers the usual case |
| A password on a share link | Changes the sharing rules; belongs in a security BRD |
| The one-time link window of a shared **plan** (`PlanShareCard.tsx`) | The same silent copy failure is there, but sharing with a partner is not in this scope |

## 12. Project Sign Off Sheet

### Signatories

The decisions are taken. Building has not been approved.

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | D-110-1 to D-110-6: option A; building not approved | 25 Dec 2026 |
