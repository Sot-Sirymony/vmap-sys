# BRD detail – V50: Management Report: from "how is my plan?" to a report someone can read (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V50 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | The Management Report already covers what a reader needs: progress, goal health with reasons, overdue and blocked work, blockers, what changed since the last final report, commentary, PDF, PowerPoint and Excel export, share links and sharing with a coach. But the experience is harder than the content:<br>- **Two places, two vocabularies.** The live report is one tab; **Saved reports** is another. A saved report is a **Draft** (figures still move) until it is **Finalised** (figures frozen), and only a final report can be compared with. Users have to learn this before they can send a monthly update.<br>- **Getting a report out takes many steps**: set the scope and period → Save as report → (new page) write commentary → Finalise → Export or Share. Nothing guides the order.<br>- **The most useful part is lowest.** "What changed" (the comparison) is near the bottom of the Summary, below tiles, charts, the health list and the period card.<br>- **Some figures are cryptic.** "Goals by health" shows `3 / 2 / 1`. What On track, At risk and Off track mean is written only inside **More detail → Goal details**.<br>- **Charts repeat.** Progress by goal and Open tasks by priority appear as bars in the Summary and again as charts under More detail.<br>- **The screen has no executive summary**, but every exported file starts with one, so the user cannot see the reader's first paragraph before sending.<br>- **Small rough edges**: the goal table shows target dates as raw ISO text; seven filters sit in one card above everything.<br>V50 fixes these in three phases: **read it** (a briefing-style Summary), **prepare and send it** (one guided path from live report to sent PDF or link), then **phone, accessibility and close-out**. Figures, health rules, freezing, verification, share-link security and D-23-3 stay exactly as they are. |

## 2. Project Background

### Register of problem statements from the source BRDs

14 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** Tabs · **What happens today:** **Management Report** (live) and **Saved reports** are separate tabs; the live page's header has **Saved reports** and **Save as report** buttons too · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-02` | **Where:** Words · **What happens today:** Draft ("figures update until you finalise"), Final ("frozen"), Finalise, Compared with, "Since {name} ({code}), frozen {date}". Comparing needs a final report, said only in a hint · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-03` | **Where:** Preparing · **What happens today:** Scope and period → Save as report → saved report page → Commentary (or Suggest a draft / Draft with AI) → Finalise → Export tab or Share card. No checklist or order · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-04` | **Where:** Summary order · **What happens today:** Tiles → two warnings → progress and priority bars → goal health and Needs attention → This period → **What changed** → More detail · **Quality hurt:** U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-05` | **Where:** Health tile · **What happens today:** "Goals by health" value `{green} / {amber} / {red}`; the words are hidden from sight (screen-reader only label) · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-06` | **Where:** Health meaning · **What happens today:** "Off track: overdue, or a blocked task or critical blocker. At risk: …" appears only under More detail → Goal details · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-07` | **Where:** Duplicates · **What happens today:** Progress by goal and Open tasks by priority are drawn twice (Summary bars and More detail charts) · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-08` | **Where:** Executive summary · **What happens today:** Exports always include an executive summary (RM-FR); the screen shows none, so the user cannot check it · **Quality hurt:** U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-09` | **Where:** Controls · **What happens today:** Report on, Vision area, Dream, Priority, Owner, Goal health, Include completed, Period and Compare in one card above the report · **Quality hurt:** F, P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-10` | **Where:** Dates · **What happens today:** The goal table's Target date shows `2027-03-31` instead of the user's date format · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-11` | **Where:** Two export places · **What happens today:** The live report and each saved report both have an Export tab; which one the reader gets is unclear · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-12` | **Where:** Reminder · **What happens today:** "It is time to prepare your monthly report." On the Saved reports page it offers **New report from this** (a copy of the latest final report); everywhere else it only opens the list, and with no final report yet it sends the user to the live report · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-13` | **Where:** Preview · **What happens today:** Users cannot see what a reviewer or coach will see before sharing, except as a list ("What the reviewer sees") · **Quality hurt:** P, U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |
| `P-14` | **Where:** Phone · **What happens today:** Tiles, charts and the goal table are wide; the controls card is long · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V50 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Arrive · **Current state (V49):** Controls card, then tiles · **Future state (V50):** One line "Reporting on **All dreams** · **This month** · as of 12 Dec" with **Change**; the briefing below<br>**Moment:** Read · **Current state (V49):** Tiles, bars, lists, then What changed · **Future state (V50):** **Briefing** order: executive summary (as exported) → What changed (or "Compare with your last report" when none) → Needs attention → Goal health with reasons → key numbers → charts on demand<br>**Moment:** Health · **Current state (V49):** `3 / 2 / 1` · **Future state (V50):** "3 on track · 2 at risk · 1 off track", with **What do these mean?** beside it<br>**Moment:** Charts · **Current state (V49):** Some twice · **Future state (V50):** Each chart once, under **Charts**<br>**Moment:** Prepare · **Current state (V49):** Save as report, then work it out · **Future state (V50):** **Prepare a report** → a four-step panel: 1 What it covers (scope, period, compare with) → 2 Your words (commentary, Suggest a draft) → 3 Check (preview as the reader sees it) → 4 Send (Finalise and choose PDF, PowerPoint, Excel, link or coach)<br>**Moment:** Words · **Current state (V49):** Draft, Final, Finalise, frozen · **Future state (V50):** **In progress** (figures still update) and **Final** (figures fixed on {date}); one line explains it where it matters<br>**Moment:** Reports list · **Current state (V49):** A separate tab with its own export · **Future state (V50):** **Reports** tab: drafts first with **Continue**, then finals; export and share live only on a report, the live page links to "Prepare a report"<br>**Moment:** Reminder · **Current state (V49):** Links to the list · **Future state (V50):** **Prepare this month's report** opens a new draft with last time's scope, sections and compare already set<br>**Moment:** Preview · **Current state (V49):** A list of what the reviewer sees · **Future state (V50):** **Preview as reader** shows the shared view exactly, before a link or coach share is created<br>**Moment:** Phone · **Current state (V49):** Wide · **Future state (V50):** One column; tiles two per row; tables become cards |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Email the report from VMS · **Why it was deleted:** Needs a sending service and consent; the link and files already travel by the user's own email · **Can come back if:** Users ask to send from VMS<br>**Candidate:** Scheduled automatic reports · **Why it was deleted:** Sending without the user's words and check defeats the commentary and freeze design (BRD 19) · **Can come back if:** Readers ask for a fixed weekly digest<br>**Candidate:** New charts (burn-down, forecast) · **Why it was deleted:** No reader asked; more charts work against the briefing · **Can come back if:** A sponsor names one<br>**Candidate:** Drag-and-drop report designer · **Why it was deleted:** Sections on/off (RM-FR-39) is enough · **Can come back if:** –<br>**Candidate:** A third report state · **Why it was deleted:** Two states (in progress, final) cover the freeze rule · **Can come back if:** –<br>Kept, but **simplified**: the guided path is a side panel with four steps, not a separate wizard page. |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

11 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | A user prepares and sends a monthly report quickly · **Measured by:** Test time from start to sent (KPI-01) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | The reader understands health and change at a glance · **Measured by:** Test: reader answers three questions (KPI-02) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | More reports get finalised and shared · **Measured by:** Database counts: drafts never finalised; finals shared or exported (KPI-04, KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | The report feels clear · **Measured by:** SUS (KPI-03) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Time to prepare and send a monthly PDF with one comment · **Source:** Usability test · **Proposed target:** Under 4 minutes for 4 of 5 users | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Readers who answer "How is it going? What got worse? What does the user need?" from a shared report · **Source:** Usability test · **Proposed target:** 5 of 5 within 2 minutes | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | System Usability Scale (SUS) for the report · **Source:** Usability test · **Proposed target:** 75 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | Reports left in progress for more than 30 days · **Source:** Database counts · **Proposed target:** 50% fewer than the baseline | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | Final reports shared or exported at least once · **Source:** Database counts · **Proposed target:** 80% or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Raw dates or untranslated words in the report pages · **Source:** Automated test · **Proposed target:** 0 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V50 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are proposals (Q-50-5). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - The Management Report and Saved reports tabs, a saved report's page, the reminder notice, the share and coach cards, the export tab, the reviewer's shared view (read-only look only).<br>- Order, wording, controls, charts and phone layout of the Summary; the path from live report to sent report. |
| 4. Scope › 4.2 Out of scope (removed under step 2, see §7.6) | - New figures, new health rules or new chart types.<br>- Emailing reports from VMS, scheduled automatic sending.<br>- Editing exported PDF or PowerPoint layouts beyond the sections already offered.<br>- Team or multi-user reports. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

6 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | The Planner reports to one reader, monthly (§1.2) | 12.1 Assumptions | Assumption recorded |
| `A-02` | The server's executive-summary text used by the exports can be returned with the report for the screen | 12.1 Assumptions | Assumption recorded |
| `A-03` | Users who exported from the live report today accept preparing a report first (Q-50-2) | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | V47 / V48 record drawer for Needs attention links (FR-50-14, Should) | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Five test participants and a design reviewer, phases 1 and 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Khmer reviewer, including the executive summary text in Khmer | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

23 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-50-01` | **Scope line**: under the tabs, one sentence "Reporting on {scope} · {period} · as of {date}" with **Change**, which opens the existing controls in a panel (scope, period, compare with, then **More filters**: priority, owner, health, include completed). Active extra filters show as chips with remove buttons · **Serves:** F, P · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-02` | **Executive summary on screen**: the Summary starts with the same 2 to 4 sentences the exports start with, from the same server text, in the user's language · **Serves:** U · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-03` | **Briefing order**: executive summary → What changed (or a one-line "Compare with your last final report to see what changed" with a chooser) → Needs attention → Goal health list with reasons → key numbers (tiles) → **Charts** (closed by default, each chart once) → Goal details table · **Serves:** U, E · **BR:** 4, 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-04` | **Health in words**: the health tile reads "{n} on track · {n} at risk · {n} off track" (zero parts left out); **What do these mean?** opens the existing definitions next to the tile and the goal health list · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-05` | **Charts once**: Progress by goal and Open tasks by priority appear once, inside Charts; each chart keeps its text summary and **View as table** · **Serves:** P · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-06` | **Dates**: every date in the report, the goal table and the saved reports list uses `formatDate` in the user's language · **Serves:** P · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-07` | **Reports tab**: the Vision Map tab **Saved reports** is renamed **Reports**: reports in progress first (with **Continue**), then final ones, newest first; search and archive as today · **Serves:** E · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-08` | **Plain states**: Draft is shown as **In progress** ("figures update until you finalise"); Final as **Final** ("figures fixed on {date}"); Finalise as **Finalise and fix the figures**. Stored values unchanged · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-09` | **Prepare a report**: the live report's main button. It creates a report in progress from the current scope and opens it with a **four-step panel**: 1 What it covers; 2 Your words (commentary per report and per goal, Suggest a draft / Draft with AI as today); 3 Check (preview as reader); 4 Send (Finalise, then PDF, PowerPoint, Excel, Share link, Share with my coach). Each step shows done / to do; steps can be done in any order except Send, which needs Finalise first, as today · **Serves:** F, U · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-10` | **Preview as reader**: shows the shared view (`SharedReportView`) of this report with the chosen sections, exactly as a reviewer or coach would see it, before any link is made · **Serves:** P, U · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-11` | **One export place**: the live report has no Export tab; it shows "To send this, use Prepare a report." Exports and shares happen from a report (in progress or final), as RM-FR rules allow today · **Serves:** E · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-12` | **Start from last time**: a new report takes the last report's scope, period length (shifted to the current period), sections, file language and compare (the last final report) · **Serves:** F · **BR:** 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-13` | **Reminder that helps**: wherever the reminder (weekly or monthly) shows, it offers **Prepare this month's report**, which creates the report with FR-50-12 applied (today's copy of the latest final report, extended to the first report when there is none) and opens the four-step panel, plus **Not this time** · **Serves:** F · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-14` | **Needs attention links**: each item opens its record in the drawer (V47 / V48) instead of leaving the report · **Serves:** F · **BR:** 7 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-50-15` | **Phone (below 600 px)**: one column; scope line with Change; tiles two per row; the goal table and Needs attention as cards; the four-step panel full screen · **Serves:** E · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-16` | **Shared view and files follow the briefing order** (executive summary, what changed, health, numbers) where the sections are included; no new content · **Serves:** U · **BR:** 7 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-50-17` | **Usability test**: `docs/UX_TEST_REPORT.md`, five tasks (say how the plan is doing; find what got worse since last month; prepare and send a PDF with a comment; share a link and check what the reader sees; read a shared report as a manager and answer three questions), five users before (phase 1) and after (phase 3) · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-50-18` | Docs: `UAT_V50.md`, user guide (Management Report, Reports), API (if any change), CHANGELOG, `km-review-v50.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-50-01` | Understand my plan quickly (Planner, checking) | 10. User stories and acceptance criteria | Built |
| `US-50-02` | Send a monthly report (Planner, reporting) | US-50-01 – Understand my plan quickly | Built |
| `US-50-03` | Fewer places (Planner) | US-50-02 – Send a monthly report | Built |
| `US-50-04` | Clear details (Planner, Reader) | US-50-03 – Fewer places | Built |
| `US-50-05` | Read it on a phone (Planner on a phone) | US-50-04 – Clear details | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

12 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-50-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about the reader and the user | 7.1 Step 1 – Question every requirement | Built |
| `BR-50-02` | No change alters a figure, a health rule, freezing, verification of stored figures, share-link security or what a reviewer or coach may see (D-23-3, RM-FR-47) · **Requested by:** Product owner · **Why:** UX must not change meaning or trust | 7.1 Step 1 – Question every requirement | Built |
| `BR-50-03` | Today's report is tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-50-04` | Remove duplicate charts · **Requested by:** Design reviewer · **Why:** P-07 | 7.2 Step 2 – Delete | Built |
| `BR-50-05` | Remove export from the live report; export happens from a report being prepared · **Requested by:** Product owner · **Why:** P-11: one place, and every file matches a stored report | 7.2 Step 2 – Delete | Built |
| `BR-50-06` | Remove the always-open controls card · **Requested by:** Planner · **Why:** P-09 | 7.2 Step 2 – Delete | Built |
| `BR-50-07` | The Summary reads like a briefing, in the order a reader needs · **Requested by:** Reader · **Why:** P-04, P-08 | 7.3 Step 3 – Simplify | Built |
| `BR-50-08` | Plain words for the report's states and health · **Requested by:** Khmer reviewer · **Why:** P-02, P-05, P-06 | 7.3 Step 3 – Simplify | Built |
| `BR-50-09` | One Reports tab instead of two report places · **Requested by:** Design reviewer · **Why:** P-01 | 7.3 Step 3 – Simplify | Built |
| `BR-50-10` | One guided path from live report to sent report · **Requested by:** Planner · **Why:** P-03 | 7.4 Step 4 – Accelerate | Built |
| `BR-50-11` | The reminder opens a ready draft · **Requested by:** Planner · **Why:** P-12 | 7.4 Step 4 – Accelerate | Built |
| `BR-50-12` | A new report starts from the last one's scope, period length, sections, language and compare choice · **Requested by:** Planner · **Why:** Every month is set up once | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the report's UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-50-01` | **Area:** Performance · **Requirement:** The Summary shows its first content in under 1.5 s for 300 goals; opening Charts adds under 500 ms | 9. Non-functional requirements | Built |
| `NFR-50-02` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Health never by colour alone (MR-FR-13); the four-step panel is a list with each step's state in text; charts keep text summaries | 9. Non-functional requirements | Built |
| `NFR-50-03` | **Area:** Trust · **Requirement:** Figures, freezing, verification ("could not be verified") and share-link rules unchanged; the preview never creates a link | 9. Non-functional requirements | Built |
| `NFR-50-04` | **Area:** Privacy · **Requirement:** The shared view and coach view show only what they show today (RM-FR-47, D-6); admins never see plan data (D-23-3) | 9. Non-functional requirements | Built |
| `NFR-50-05` | **Area:** Consistency · **Requirement:** The executive summary on screen and in files comes from one server source | 9. Non-functional requirements | Built |
| `NFR-50-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate, and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

13 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-50-01` | **Given:** A plan with a final report from last month · **When:** I open the Management Report · **Then:** It starts with the executive summary, then What changed since last month | US-50-01 – Understand my plan quickly | Built; UAT result not recorded |
| `AC-50-02` | **Given:** 3 goals on track, 2 at risk, 1 off track · **When:** I read the health tile · **Then:** "3 on track · 2 at risk · 1 off track"; What do these mean? explains each in words | US-50-01 – Understand my plan quickly | Built; UAT result not recorded |
| `AC-50-03` | **Given:** No final report yet · **When:** I open the report · **Then:** A line says "Compare with your last final report to see what changed", with a chooser that is empty and says why | US-50-01 – Understand my plan quickly | Built; UAT result not recorded |
| `AC-50-04` | **Given:** The live report · **When:** I choose Prepare a report · **Then:** A report in progress opens with the four-step panel; step 1 shows the scope I was looking at | US-50-02 – Send a monthly report | Built; UAT result not recorded |
| `AC-50-05` | **Given:** Steps 1 to 3 done · **When:** I choose Send → PDF · **Then:** I am asked to finalise first ("figures will be fixed on {date}"); after confirming, the PDF downloads and step 4 shows done | US-50-02 – Send a monthly report | Built; UAT result not recorded |
| `AC-50-06` | **Given:** A report in progress · **When:** I choose Preview as reader · **Then:** I see exactly the reviewer's view; no share link exists afterwards | US-50-02 – Send a monthly report | Built; UAT result not recorded |
| `AC-50-07` | **Given:** Last month I reported on Dream D-002 in English with three sections · **When:** I choose Prepare this month's report from the reminder · **Then:** The new report has D-002, this month, the same sections and language, compared with last month's final report | US-50-02 – Send a monthly report | Built; UAT result not recorded |
| `AC-50-08` | **Given:** The Vision Map tabs · **When:** I look · **Then:** Map, Timeline, Management Report, Reports; Reports lists reports in progress first | US-50-03 – Fewer places | Built; UAT result not recorded |
| `AC-50-09` | **Given:** The live report · **When:** I look for Export · **Then:** There is no Export tab; a line points to Prepare a report | US-50-03 – Fewer places | Built; UAT result not recorded |
| `AC-50-10` | **Given:** Any report · **When:** I open Charts · **Then:** Each chart appears once, with View as table | US-50-04 – Clear details | Built; UAT result not recorded |
| `AC-50-11` | **Given:** Khmer is the language · **When:** I read the goal table · **Then:** Target dates are in the Khmer date format | US-50-04 – Clear details | Built; UAT result not recorded |
| `AC-50-12` | **Given:** A 360 px screen · **When:** I open the report · **Then:** One column, no sideways scroll; the goal table shows as cards | US-50-05 – Read it on a phone | Built; UAT result not recorded |
| `AC-50-13` | **Given:** A reviewer opens a share link · **Then:** The view starts with the executive summary and what changed (if included), and shows nothing that is not shown today | US-50-05 – Read it on a phone | Built; UAT result not recorded |

### Source text: acceptance and test notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 10. User stories and acceptance criteria | **Reader and coach** (read-only) |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 12, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – Vision Map **Management Report** user experience<br>**Item:** Version · **Value:** 50.0.0 – Draft<br>**Item:** Date · **Value:** 12 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-50-1)<br>**Item:** Parent documents · **Value:** BRD 18 (Management Report, MR-FR), BRD 19 (saved reports, commentary, sharing, compare, RM-FR), BRD 37 (Vision Map tabs), BRD 38.5 (helpers in the report), [BRD 46](VMS_BRD_V46.0.0.md) to [BRD 49](VMS_BRD_V49.0.0.md) (UX method)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 50.0.0 · **Change:** First draft. V47 to V49 improved the Tree and the Timeline. V50 does the same for the **Management Report** and **Saved reports** tabs: understanding the plan's health, preparing a report for a manager, sponsor, mentor or coach, and sharing it. It changes no figure, health rule, freeze rule or sharing rule · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has with the report. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Can the user read the plan's health and understand why, without help? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How many steps from "my manager wants a monthly update" to a sent PDF or link? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does it feel like a clear briefing, not a dashboard of numbers? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Does the reader learn what changed, what is at risk, and what the user will do next? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data exists for the report. This BRD rests on:<br>- **A heuristic review as built** (12 Dec 2026): `ManagementReportPage.tsx`, the `components/report/` folder (Summary about 540 lines, Controls, Details, Export, Share, Commentary, Compare, Reminder), `SavedReportsPage.tsx`, `SavedReportPage.tsx` and the shared report view. Each problem in §3.1 points at what the screens do today.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline usability test (Q-50-5).<br>Assumption A-01: the main user is the **Planner** who reports monthly (sometimes weekly) to one reader: a manager, sponsor, mentor or coach. The reader spends two minutes on the report. |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Usability test on today's report (FR-50-17); executive summary on screen (server field + UI) and briefing order (FR-50-02, 03); health in words, charts once, dates (FR-50-04 to 06); scope line (FR-50-01) · **Why this order:** Baseline, then reading the report<br>**Phase:** 2 · **Content:** Reports tab and plain states (FR-50-07, 08); Prepare a report with the four-step panel and preview (FR-50-09, 10); one export place (FR-50-11); start from last time and the reminder (FR-50-12, 13); drawer links (FR-50-14) · **Why this order:** Preparing and sending<br>**Phase:** 3 · **Content:** Phone (FR-50-15); shared view and files in briefing order (FR-50-16); second test; UAT, Khmer, user guide, CHANGELOG (FR-50-17, 18) · **Why this order:** Measure and release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

4 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Removing live export slows users who want a quick file · **Likelihood:** Medium · **Impact:** Medium · **Mitigation:** Prepare a report starts filled in; Send is two clicks after it (Q-50-2) | 12.4 Risks | Risk recorded in V50 |
| `R-02` | Renaming Draft to In progress confuses users of V19 · **Likelihood:** Low · **Impact:** Low · **Mitigation:** One-line note on the Reports tab for 30 days | 12.4 Risks | Risk recorded in V50 |
| `R-03` | The guided panel feels compulsory · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Steps in any order except Send; panel can be collapsed | 12.4 Risks | Risk recorded in V50 |
| `R-04` | The on-screen executive summary differs from the file · **Likelihood:** Low · **Impact:** High · **Mitigation:** One server source (NFR-50-05); a test compares them | 12.4 Risks | Risk recorded in V50 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Figures, health rules, freeze and verification rules, share-link rules and coach sharing unchanged (BR-50-02).<br>- Archive before delete for final reports; in-progress drafts may still be deleted as today.<br>- Only one server change is expected: the executive summary returned with the report. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope · **Named person:** To be named (Q-50-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording, exported files in Khmer · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Planner, checking** · **Goal:** "How is my plan?" in one minute · **What V50 gives them:** A briefing Summary: a few sentences, what changed, what needs attention<br>**Persona:** **Planner, reporting** · **Goal:** Send a monthly update to a manager · **What V50 gives them:** **Prepare a report**: one guided path, preview, send<br>**Persona:** **Reader** (manager, sponsor, mentor, through a link or file) · **Goal:** Understand status and asks in two minutes · **What V50 gives them:** The same briefing order in the shared view and files, health explained in words<br>**Persona:** **Coach** · **Goal:** Read a participant's shared reports · **What V50 gives them:** The same briefing order, read-only<br>**Persona:** **Planner on a phone** · **Goal:** Glance at health before a meeting · **What V50 gives them:** One-column Summary, compact controls |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-50-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-50-2` | May export be removed from the live report, so every file comes from a stored report? · **Proposed answer:** Yes | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-50-3` | Rename the Saved reports tab to Reports? · **Proposed answer:** Yes | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-50-4` | Rename Draft to In progress in the interface (stored value unchanged)? · **Proposed answer:** Yes | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-50-5` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-50-6` | Should Charts be open by default for users who opened them last time? · **Proposed answer:** Yes, remembered in this browser | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
