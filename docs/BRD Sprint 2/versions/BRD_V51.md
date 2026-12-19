# BRD detail – V51: Saved reports: write, finalise, share and look back with ease (user experience)

> Part of the consolidated BRD, [BRD_VisionMappingManagementSystem_v70.0.0.md](../BRD_VisionMappingManagementSystem_v70.0.0.md). This file holds the V51 register rows and source text that match the current system, grouped by the BRD section they belong to. The main BRD describes the system as a whole; all versions are listed in the [version index](README.md).

## 1. Executive Summary

### Source text: executive summaries and terms of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 2. Executive summary | Saved reports are strong underneath: drafts with live figures, final reports with frozen and verified figures, commentary in four sections plus notes per goal, rule-based and AI drafting, PDF / PowerPoint / Excel with a download history, expiring share links with view counts, and sharing with a coach. Using them is harder than it needs to be:<br>- **The list is a table, not a history.** Eight columns (name, code, report on, period, status, compared with, last changed, finalised on). It does not show who a report is shared with, does not group a monthly series, and offers no way to see progress across reports.<br>- **One report's page puts sharing before the report.** For a final report, the Share card and the Coach card sit above the tabs; five header buttons (All saved reports, Finalise, New report from this, Archive, Delete draft) have nearly equal weight; the name is an always-open text field with a Rename button.<br>- **Writing is a wall of boxes.** Four large text areas in two columns, plus one note box **for every goal** in scope. "Suggest a draft" and "Draft with AI" sit side by side with no difference explained. When a save fails, the page says "Not saved, retry" but offers no button.<br>- **The commentary appears only on the Summary tab.** On Details or Export it is out of sight.<br>- **Sharing is in two cards**, with link rules ("not shown again", expiry, sections) learnt by trial.<br>- **Small rough edges**: exported file names keep only English letters and digits, so a report named in Khmer loses its name; the download history shows "English" or "ខ្មែរ" without translation; the verification warning ("Its stored figures may have been changed") alarms without saying what to do.<br>V51 fixes these in three phases: **a page that reads well** (layout, actions, writing), **share with control**, then **history across reports**, with phone, accessibility and close-out at the end. |

## 2. Project Background

### Register of problem statements from the source BRDs

17 items; version state: Built.


| ID | Problem (as written in the source) | Source section | Current status |
|---|---|---|---|
| `P-01` | **Where:** List · **What happens today:** Eight columns; Compared with shows a code; nothing shows sharing (links, coach) or downloads · **Quality hurt:** E, U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-02` | **Where:** List · **What happens today:** No grouping by series (same scope, consecutive periods); finding "the March report for Dream D-002" means searching names · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-03` | **Where:** List · **What happens today:** No view of how headline figures moved across final reports · **Quality hurt:** U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-04` | **Where:** Report page header · **What happens today:** Five buttons of similar weight; Archive next to Finalise; Delete draft in red in the header · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-05` | **Where:** Report page · **What happens today:** The name is an always-visible input with a Rename button, even on a final report · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-06` | **Where:** Report page · **What happens today:** On a final report, Share and Coach cards sit above the report tabs, pushing the report down · **Quality hurt:** U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-07` | **Where:** Draft settings · **What happens today:** The full controls card (scope, period, five filters, compare) sits on the page; each change saves at once; a scope change silently drops the comparison · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-08` | **Where:** Commentary · **What happens today:** Four sections × 4-line boxes in two columns, then a note box for every goal (20+ boxes for a large scope) · **Quality hurt:** F | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-09` | **Where:** Commentary · **What happens today:** **Suggest a draft** (rules) and **Draft with AI** side by side, unexplained; both fill only empty sections, which is not said · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-10` | **Where:** Commentary · **What happens today:** "Not saved, retry" with no retry action; leaving the page with unsaved text gives no warning · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-11` | **Where:** Commentary · **What happens today:** Visible only on the Summary tab · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-12` | **Where:** Finalise · **What happens today:** A confirm says figures will be frozen; it does not warn when the commentary is empty or the comparison is missing · **Quality hurt:** U | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-13` | **Where:** Sharing · **What happens today:** Two cards (link, coach); link state, expiry, sections and view counts in a long list; the link is shown once (security), which surprises users · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-14` | **Where:** Files · **What happens today:** File names keep only `A–Z a–z 0–9 _ -` (`SavedReportService.fileName`); Khmer names are lost · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-15` | **Where:** Download history · **What happens today:** "English" / "ខ្មែរ" written directly, not translated; time shown as `HH:mm` only · **Quality hurt:** P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-16` | **Where:** Verification · **What happens today:** "This report could not be verified. Its stored figures may have been changed." No next step · **Quality hurt:** E, P | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |
| `P-17` | **Where:** Phone · **What happens today:** Header buttons wrap; two-column commentary; long share list · **Quality hurt:** E | 3.1 Problems (heuristic review, 12 Dec 2026) | Addressed by V51 |

### Source text: background, current state, origin and analysis notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 6. Current-state vs future-state journey | **Moment:** Open Reports · **Current state (with V50):** Table of 8 columns · **Future state (V51):** **Series cards**: one card per series (scope + cadence) with its latest report, state, who can see it, and **Open** / **Continue**; **All reports** table with 5 default columns (name, period, state, shared, last changed)<br>**Moment:** Look back · **Current state (with V50):** Open reports one by one · **Future state (V51):** **Trend** in a series: overall progress, on track / at risk / off track, overdue and blocked, per final report, as a small table with a chart<br>**Moment:** Open a report · **Current state (with V50):** Share cards above, five buttons · **Future state (V51):** Report first. Header: state line, one main action (**Continue preparing** for in progress; **Share or download** for final) and a **⋯** menu (Rename, New report from this, Archive, Delete draft)<br>**Moment:** Settings of a draft · **Current state (with V50):** Full controls card · **Future state (V51):** The V50 scope line with **Change**; a scope change that drops the comparison asks first<br>**Moment:** Write · **Current state (with V50):** 4 boxes + a box per goal · **Future state (V51):** One column, sections in order, each with a one-line prompt; **Goal notes** lists only goals off track, at risk or changed since last time, with **Add a note for another goal**<br>**Moment:** Suggest · **Current state (with V50):** Two buttons · **Future state (V51):** One **Suggest text** menu: "From your plan (no AI)" and "With AI" (when on); says "fills empty sections only" and offers **Replace this section** per section<br>**Moment:** Save · **Current state (with V50):** "Not saved, retry" · **Future state (V51):** "Not saved. **Try again**"; leaving with unsaved text asks first; "Saved 12:04" after success<br>**Moment:** Where commentary shows · **Current state (with V50):** Summary tab only · **Future state (V51):** A **Commentary** tab beside Summary, Details and Export, plus the summary card as today<br>**Moment:** Finalise · **Current state (with V50):** One confirm · **Future state (V51):** A short check: commentary filled? comparison set? preview seen? Each with a link; **Finalise anyway** stays possible<br>**Moment:** Share · **Current state (with V50):** Two cards above the report · **Future state (V51):** **Who can see this** panel (a tab or side panel): links (state, views, last viewed, ends, sections, Stop), coach (on / off), downloads; **Create link** keeps today's once-only rule and says so before creating<br>**Moment:** Files · **Current state (with V50):** Khmer names lost · **Future state (V51):** File names keep Khmer letters (and other letters), still safe for every operating system<br>**Moment:** Verify · **Current state (with V50):** Alarming text · **Future state (V51):** "We could not confirm these figures are unchanged since {date}. Sharing is off for this report. Make a new report from your plan to share current figures." with **New report from this** |
| 7. Business requirements › 7.6 The method applied to this BRD | Candidates questioned and **deleted** before drafting:<br>**Candidate:** Edit a final report · **Why it was deleted:** Breaks the freeze and verification design (RM-FR) · **Can come back if:** –<br>**Candidate:** Reader comments on shared links · **Why it was deleted:** A new channel, sign-in and moderation question · **Can come back if:** Readers ask to reply in VMS<br>**Candidate:** Show a share link again · **Why it was deleted:** A security choice (token shown once) · **Can come back if:** –<br>**Candidate:** Folders or tags for reports · **Why it was deleted:** Series grouping covers the need · **Can come back if:** Users keep several unrelated series<br>**Candidate:** Compare any two reports side by side · **Why it was deleted:** The trend table and "What changed" (vs last final) cover the main need · **Can come back if:** Users ask for it after V51<br>**Candidate:** Extend a link's expiry · **Why it was deleted:** Simpler to make a new link; avoids long-lived links · **Can come back if:** Readers lose access too often<br>Kept, but **simplified**: the trend shows four figures only (overall progress, health split, overdue, blocked). |

## 3. Business Objectives

### Register of objectives, measures and KPIs from the source BRDs

11 items; version state: Built.


| ID | Objective or measure (as written in the source) | Source section | Current status |
|---|---|---|---|
| `OBJ-01` | Writing and finalising a report is quick and safe · **Measured by:** Test time; lost-text incidents (KPI-01, KPI-02) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-02` | The user always knows who can see a report · **Measured by:** Test question (KPI-03) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-03` | Reports become a useful history · **Measured by:** Test task: find last quarter's report and say how progress moved (KPI-04) | 3.2 Business objectives | Target defined; result not recorded |
| `OBJ-04` | The saved reports experience feels clear · **Measured by:** SUS (KPI-05) | 3.2 Business objectives | Target defined; result not recorded |
| `KPI-01` | Time to write a 4-section commentary with suggestions and finalise · **Source:** Usability test · **Proposed target:** Under 8 minutes for 4 of 5 users | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-02` | Test users who lose typed text · **Source:** Usability test · **Proposed target:** 0 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-03` | Test users who correctly say who can see a given report · **Source:** Usability test · **Proposed target:** 5 of 5 | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-04` | Test users who find a 3-month-old report and describe the change in progress · **Source:** Usability test · **Proposed target:** 5 of 5 within 1 minute | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-05` | System Usability Scale (SUS) for saved reports · **Source:** Usability test · **Proposed target:** 75 or more | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-06` | Final reports finalised with empty commentary · **Source:** Database counts · **Proposed target:** 50% fewer than the baseline | 11. Success metrics / KPIs | Target defined; result not recorded |
| `KPI-07` | V51 UAT cases with a recorded result; Khmer strings reviewed · **Source:** UAT, km-review file · **Proposed target:** 100% | 11. Success metrics / KPIs | Target defined; result not recorded |

### Source text: objectives, benefits and success measures written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 11. Success metrics / KPIs | Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are proposals (Q-51-5). |

## 4. Project Scope & Deliverables

### Source text: scope statements of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 4. Scope › 4.1 In scope | - The Reports list (V50 name), one saved report's page, commentary writing, finalising, share links, coach sharing, download history, file names, archive / restore / delete, the verification message. |
| 4. Scope › 4.2 Out of scope | Already covered by BRD 50 (not repeated): the tab name **Reports**, the words **In progress / Final**, the **Prepare a report** four-step panel, **Preview as reader**, **start from last time**, the reminder, export only from saved reports.<br>Removed under step 2 (see §7.6):<br>- Editing a final report's figures or commentary.<br>- Comments from readers on shared reports.<br>- Re-showing a share link after it was created.<br>- Emailing reports from VMS. |

## 5. Assumptions & Constraints

### Register of assumptions and dependencies from the source BRDs

6 items; version state: Built.


| ID | Assumption or dependency (as written in the source) | Source section | Current status |
|---|---|---|---|
| `A-01` | Users keep series as described in §1.2 | 12.1 Assumptions | Assumption recorded |
| `A-02` | Series can be derived from existing data (copy source and scope) with one new optional column, `series_id`, filled for existing reports by a migration | 12.1 Assumptions | Assumption recorded |
| `A-03` | Frozen figures of final reports hold everything the trend needs | 12.1 Assumptions | Assumption recorded |
| `DEP-01` | BRD 50 built (Reports tab, states, Prepare panel, preview) | 12.3 Dependencies | Dependency recorded |
| `DEP-02` | Five test participants and a design reviewer, phases 1 and 3 | 12.3 Dependencies | Dependency recorded |
| `DEP-03` | Khmer reviewer, including Khmer file names on Windows and macOS | 12.3 Dependencies | Dependency recorded |

## 6. Functional Requirements

### 6.37 Full functional requirement register, V1 to V70 (current system only)

28 items; version state: Built.


| ID | Requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `FR-51-01` | **Series**: a report belongs to the series of the report it was made from (New report from this, Prepare this month's report) or, failing that, to the series of reports with the same scope. The list shows one card per series: scope, cadence (monthly / weekly / mixed), latest report with its state, period and who can see it, count of reports, **Open** (final) or **Continue** (in progress) · **Serves:** F, U · **BR:** 8, 12 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-02` | **All reports table**: five default columns (name, period, state, shared, last changed); code, compared with and finalised on available under **Columns**. Filter by state, scope and shared (link, coach, none); search as today · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-03` | **Shared column**: "Link · 3 views", "Coach", "Link and coach", or "Not shared"; an expired or stopped link does not count · **Serves:** E · **BR:** 8 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-04` | **Trend**: in a series, a table and line chart of its final reports by period: overall progress, on track / at risk / off track counts, overdue tasks, blocked tasks, from each report's frozen figures. The chart has a text summary and View as table · **Serves:** U · **BR:** 10 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-05` | **Report page layout**: header with the state line ("In progress · figures update until you finalise" or "Final · figures fixed on {date}"), one main action (**Continue preparing** opens the V50 panel; **Share or download** opens Who can see this) and a **⋯** menu: Rename, New report from this, Archive / Restore, Delete draft (in progress only). The report tabs come straight after the header · **Serves:** E, P · **BR:** 4, 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-06` | **Rename** opens a small dialog with the name; final reports can still be renamed (as today) · **Serves:** P · **BR:** 4 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-07` | **Scope change guard**: on a report in progress, changing scope when a comparison is set asks "This drops the comparison with {name}. Change anyway?" · **Serves:** P · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-08` | **Commentary tab**: the report gains a Commentary tab (with Summary, Details, Export); Summary keeps the read-only commentary card at the top · **Serves:** E · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-09` | **Guided writing**: sections in one column, in reading order (Highlights, Risks and issues, Decisions and support needed, Focus for next period), each with a one-line prompt and a character count near the limit (2,000) · **Serves:** F, P · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-10` | **Goal notes on demand**: the goal notes list shows goals that are off track, at risk, or changed since the compared report; **Add a note for another goal** picks from the rest. Notes already written always show · **Serves:** F · **BR:** 5 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-11` | **Suggest text**: one menu with "From your plan (no AI)" and, when AI is available, "With AI (uses your AI allowance)". It fills empty sections only and says so; each filled section shows Suggested (as today) and **Replace with a suggestion** for a section that already has text · **Serves:** E · **BR:** 6 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-12` | **Safe saving**: the save state reads "Saving…", "Saved {time}", or "Not saved. **Try again**" (a button that saves now). Leaving the page, or closing the tab, with unsaved changes asks first · **Serves:** P · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-13` | **Finalise check**: the finalise dialog lists three checks with links: commentary written (or "Nothing needed" ticked), compared with a final report (when one exists in the series), previewed as reader. Unmet checks are warnings; **Finalise anyway** and **Finalise** both freeze as today · **Serves:** U · **BR:** 11 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-14` | **Who can see this** panel: one place, opened from the main action and from a **Sharing** tab: (a) share links with state, made / ends / last viewed dates, view count, sections, **Stop**; (b) coach sharing on / off with what the coach sees; (c) download history. Before **Create link**: "You can copy this link only once, now. If you lose it, stop it and make a new one." · **Serves:** E, P · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-15` | **Sharing on a report in progress**: the panel explains "Share once the report is final" with **Finalise** (RM-FR-46 unchanged) · **Serves:** E · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-16` | **File names in any language**: file names keep letters and digits of any script (Unicode letters and numbers), replace spaces with `_`, drop characters unsafe on Windows, macOS and Linux, and keep the 80-character limit and the date suffix (RM-FR-38 updated) · **Serves:** P · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-17` | **Download history**: language names through `tr()`; date and time with `formatDate` in the user's language · **Serves:** P · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-18` | **Verification message**: the plain text in §6 with **New report from this**; sharing stays off (unchanged) · **Serves:** E, P · **BR:** 9 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-19` | **Archive and delete clarity**: Archive says what stops (links, coach) as today and that the report stays in the series as archived; Delete draft says the draft and its commentary are removed and the series is unaffected · **Serves:** P · **BR:** 9 · **Priority:** Should | 8. Functional requirements | Built |
| `FR-51-20` | **Phone (below 600 px)**: series cards; the report header with one main action and ⋯; commentary one column; Who can see this as a full-screen panel · **Serves:** E · **BR:** 7 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-21` | **Usability test**: `docs/UX_TEST_SAVED_REPORTS.md`, five tasks (write and finalise this month's commentary; share with your manager for 30 days and your coach; tell who can see last month's report; find March's report and say how progress moved since; recover from a failed save), five users before (phase 1) and after (phase 3) · **Serves:** U · **BR:** 3 · **Priority:** Must | 8. Functional requirements | Built |
| `FR-51-22` | Docs: `UAT_V51.md`, user guide (Reports), API (series and trend), CHANGELOG, `km-review-v51.csv` · **Priority:** Must | 8. Functional requirements | Built |
| `US-51-01` | Find and follow a series (Planner, looking back) | 10. User stories and acceptance criteria | Built |
| `US-51-02` | Write safely (Planner, writing) | US-51-01 – Find and follow a series | Built |
| `US-51-03` | Finalise with confidence (Planner) | US-51-02 – Write safely | Built |
| `US-51-04` | Control who sees it (Planner, sharing) | US-51-03 – Finalise with confidence | Built |
| `US-51-05` | Files and messages in my language (Planner) | US-51-04 – Control who sees it | Built |
| `US-51-06` | Phone (Planner) | US-51-05 – Files and messages in my language | Built |

### 6.38 Full business rule register, V1 to V70 (current system only)

12 items; version state: Built.


| ID | Business rule (as written in the source) | Source section | Current status |
|---|---|---|---|
| `BR-51-01` | Every change names the UX quality it serves (§1.1) · **Requested by:** Product owner · **Why:** Keeps the work about the user | 7.1 Step 1 – Question every requirement | Built |
| `BR-51-02` | No change alters figures, freezing, verification, share-link security (token shown once, expiry, stop), coach sharing rules or D-23-3 · **Requested by:** Product owner (RM-FR-46 to 51, D-6) · **Why:** Trust in reports | 7.1 Step 1 – Question every requirement | Built |
| `BR-51-03` | Today's screens are tested with five users before changes ship, and again after · **Requested by:** Design reviewer · **Why:** Measure first | 7.1 Step 1 – Question every requirement | Built |
| `BR-51-04` | Remove the always-open rename field and the second-row buttons; actions go in one menu · **Requested by:** Design reviewer · **Why:** P-04, P-05 | 7.2 Step 2 – Delete | Built |
| `BR-51-05` | Remove note boxes for goals that need no note from first view · **Requested by:** Planner · **Why:** P-08 | 7.2 Step 2 – Delete | Built |
| `BR-51-06` | Remove the two-button suggest choice · **Requested by:** Planner · **Why:** P-09 | 7.2 Step 2 – Delete | Built |
| `BR-51-07` | The report comes first on its page; sharing lives in one panel · **Requested by:** Planner · **Why:** P-06, P-13 | 7.3 Step 3 – Simplify | Built |
| `BR-51-08` | The list shows series and who can see each report · **Requested by:** Planner · **Why:** P-01, P-02 | 7.3 Step 3 – Simplify | Built |
| `BR-51-09` | Messages say what happened and what to do next (verification, save errors) · **Requested by:** Design reviewer · **Why:** P-10, P-16 | 7.3 Step 3 – Simplify | Built |
| `BR-51-10` | A trend across a series' final reports, without opening each · **Requested by:** Planner · **Why:** P-03 | 7.4 Step 4 – Accelerate | Built |
| `BR-51-11` | A finalise check that catches a missing commentary or comparison before freezing · **Requested by:** Planner · **Why:** P-12 | 7.4 Step 4 – Accelerate | Built |
| `BR-51-12` | Reports are grouped into series automatically (same scope; reports made with New report from this or Prepare this month's report) · **Requested by:** Planner · **Why:** P-02 without manual tagging | 7.5 Step 5 – Automate | Built |

### Source text: functional detail written without IDs (design, data, API, screens, rules and notes)

| Source section | Text (as written in the source) |
|---|---|
| 7. Business requirements | The five-step method is applied to the saved-report UX: question, delete, simplify, accelerate, then automate. |

## 7. Non-Functional Requirements

### 7.10 Full non-functional requirement register, V1 to V70 (current system only)

6 items; version state: Built.


| ID | Non-functional requirement (as written in the source) | Source section | Current status |
|---|---|---|---|
| `NFR-51-01` | **Area:** Performance · **Requirement:** The Reports list with 200 reports and series loads in under 1 s; a 24-report trend in under 1 s, from stored figures only | 9. Non-functional requirements | Built |
| `NFR-51-02` | **Area:** Accessibility · **Requirement:** WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Save state and Try again announced; the leave-page warning uses the browser's own dialog or an accessible one; the trend chart has a table | 9. Non-functional requirements | Built |
| `NFR-51-03` | **Area:** Trust · **Requirement:** Frozen figures are read, never recomputed, for the trend; verification still runs on every view | 9. Non-functional requirements | Built |
| `NFR-51-04` | **Area:** Privacy · **Requirement:** Who can see this shows the user's own links and coach share only; readers and coaches see nothing new; admins never see plan data (D-23-3) | 9. Non-functional requirements | Built |
| `NFR-51-05` | **Area:** Security · **Requirement:** Share-link tokens are still shown once and stored hashed; series and trend endpoints are user-scoped (404 otherwise) and in the access sweep | 9. Non-functional requirements | Built |
| `NFR-51-06` | **Area:** Quality · **Requirement:** `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass | 9. Non-functional requirements | Built |

## 8. User Acceptance Criteria

### 8.3 Full acceptance criteria register, V1 to V70 (current system only)

14 items; version state: Built.


| ID | Acceptance criterion (as written in the source) | Source section | Current status |
|---|---|---|---|
| `AC-51-01` | **Given:** Six monthly reports on Dream D-002, each made from the previous one · **When:** I open Reports · **Then:** One series card "D-002 · Monthly · 6 reports", latest state and who can see it | US-51-01 – Find and follow a series | Built; UAT result not recorded |
| `AC-51-02` | **Given:** That series · **When:** I open its trend · **Then:** A table and chart of the five final reports' progress, health split, overdue and blocked, by month | US-51-01 – Find and follow a series | Built; UAT result not recorded |
| `AC-51-03` | **Given:** A report shared by link (3 views) and with my coach · **When:** I look at the All reports table · **Then:** Its Shared column says "Link and coach · 3 views" | US-51-01 – Find and follow a series | Built; UAT result not recorded |
| `AC-51-04` | **Given:** A report in progress on 12 goals, 3 at risk · **When:** I open Commentary · **Then:** Four sections in one column; goal notes show the 3 at-risk goals, with Add a note for another goal | US-51-02 – Write safely | Built; UAT result not recorded |
| `AC-51-05` | **Given:** Empty Highlights, written Risks · **When:** I choose Suggest text → From your plan · **Then:** Highlights is filled and marked Suggested; Risks is unchanged and offers Replace with a suggestion | US-51-02 – Write safely | Built; UAT result not recorded |
| `AC-51-06` | **Given:** The network fails while saving · **Then:** "Not saved. Try again"; pressing it saves; leaving before it saves asks me first | US-51-02 – Write safely | Built; UAT result not recorded |
| `AC-51-07` | **Given:** Empty commentary and no comparison, while a final report exists in the series · **When:** I choose Finalise · **Then:** The dialog shows both as warnings with links; Finalise anyway freezes the report | US-51-03 – Finalise with confidence | Built; UAT result not recorded |
| `AC-51-08` | **Given:** A final report · **When:** I open Who can see this · **Then:** Links, coach sharing and downloads are in one place; Create link warns the link is shown once | US-51-04 – Control who sees it | Built; UAT result not recorded |
| `AC-51-09` | **Given:** A report in progress · **When:** I open Who can see this · **Then:** It says to finalise first, with Finalise | US-51-04 – Control who sees it | Built; UAT result not recorded |
| `AC-51-10` | **Given:** A final report · **When:** I open its page · **Then:** The report tabs come straight after the header; no share card above them | US-51-04 – Control who sees it | Built; UAT result not recorded |
| `AC-51-11` | **Given:** A report named "របាយការណ៍ ខែធ្នូ" · **When:** I download the PDF · **Then:** The file name keeps the Khmer words, with `_` for spaces and the date suffix | US-51-05 – Files and messages in my language | Built; UAT result not recorded |
| `AC-51-12` | **Given:** Khmer is the language · **When:** I read the download history · **Then:** Language names and dates are in Khmer | US-51-05 – Files and messages in my language | Built; UAT result not recorded |
| `AC-51-13` | **Given:** A report that failed verification · **When:** I open it · **Then:** The plain message and New report from this; sharing stays off | US-51-05 – Files and messages in my language | Built; UAT result not recorded |
| `AC-51-14` | **Given:** A 360 px screen · **When:** I open Reports and a report · **Then:** Series cards; one main action and ⋯; no sideways scroll | US-51-06 – Phone | Built; UAT result not recorded |

## 9. Project Timeline and Deliverables

### Source text: document control, implementation phases and build records of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Document header | Dec 12, 2026 |
| 1. Document control | **Item:** Document · **Value:** Business Requirements Document (BRD) – Vision Map **Saved reports** user experience<br>**Item:** Version · **Value:** 51.0.0 – Draft<br>**Item:** Date · **Value:** 12 Dec 2026<br>**Item:** Author · **Value:** BA (drafted with Claude Code)<br>**Item:** Requested by · **Value:** Product owner – **name to be filled in** (Q-51-1)<br>**Item:** Parent documents · **Value:** BRD 19 (saved reports, RM-FR-16 to RM-FR-51), [BRD 50](VMS_BRD_V50.0.0.md) (Management Report UX: Reports tab, In progress / Final, Prepare a report panel, preview as reader, start from last time), BRD 9 (coach access, D-6), BRD 23 (D-23-3)<br>**Item:** Approvers · **Value:** Sponsor, Product owner, Design reviewer, Khmer reviewer<br>**Version:** 51.0.0 · **Change:** First draft. BRD 50 set the path **into** a saved report (Prepare a report). V51 improves life **inside** saved reports: the list as a history, one report's page, writing the commentary, finalising, managing who it is shared with, and looking back across months. It changes no figure, freeze, verification, sharing or privacy rule · **Author:** BA |
| 1. Document control › 1.1 What "user experience" means here | User experience (UX) is the whole experience a person has with their saved reports. Each requirement names the quality it serves:<br>**Quality:** **Easy** · **Question it answers:** Does the user know what state a report is in, what to do next, and who can see it? · **Code:** E<br>**Quality:** **Efficient** · **Question it answers:** How much effort to write the commentary, finalise, share, and find last quarter's report? · **Code:** F<br>**Quality:** **Pleasant** · **Question it answers:** Does writing feel safe (nothing lost) and sharing feel under control? · **Code:** P<br>**Quality:** **Useful** · **Question it answers:** Does the history of reports show the user and their reader how the plan moved over time? · **Code:** U |
| 1. Document control › 1.2 Evidence and assumptions | No usage data exists. This BRD rests on:<br>- **A heuristic review as built** (12 Dec 2026): `SavedReportsPage.tsx` (the list), `SavedReportPage.tsx` (one report), `ReportCommentaryCard.tsx`, `ReportShareCard.tsx`, `ReportCoachShareCard.tsx`, `ReportExportHistory.tsx`, `ReportReminderNotice.tsx` and `SavedReportService.java` (names, file names, copy). Each problem in §3.1 points at what the screens do today.<br>- **BRD 50 is assumed built first.** Where V50 already covers a point (tab name, state words, the four-step panel, preview, start from last time), V51 does not repeat it; §4.2 lists them.<br>- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-51-5).<br>Assumption A-01: the main user keeps one **report series**: one report a month (sometimes weekly) on the same scope, for the same reader, building up 6 to 24 reports over time. |
| Implementation phases | Each phase builds backend and frontend together.<br>**Phase:** 1 · **Content:** Usability test on today's screens (FR-51-21); report page layout, rename dialog, scope guard (FR-51-05 to 07); Commentary tab, guided writing, goal notes on demand, Suggest text, safe saving (FR-51-08 to 12); download history, verification message (FR-51-17, 18) · **Why this order:** Baseline, then the page people spend most time on<br>**Phase:** 2 · **Content:** Finalise check (FR-51-13); Who can see this, sharing on a report in progress (FR-51-14, 15); file names (FR-51-16); archive and delete clarity (FR-51-19) · **Why this order:** Finalising and sharing<br>**Phase:** 3 · **Content:** Series (migration adding `series_id`, backfilled), series cards, All reports table, Shared column, trend (FR-51-01 to 04); phone (FR-51-20); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-51-21, 22) · **Why this order:** History across reports, then measure and release |

## 10. Risks and Mitigation Strategies

### Risk register carried over from the source BRDs

4 items; version state: Built.


| ID | Risk (as written in the source) | Source section | Current status |
|---|---|---|---|
| `R-01` | Series grouping puts a report in the wrong series · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** **Move to series** in the ⋯ menu (Should); grouping never changes the report itself | 12.4 Risks | Risk recorded in V51 |
| `R-02` | Hiding goal notes hides a note the user wanted · **Likelihood:** Low · **Impact:** Medium · **Mitigation:** Written notes always show; Add a note for another goal lists all goals | 12.4 Risks | Risk recorded in V51 |
| `R-03` | Unicode file names break on some systems · **Likelihood:** Low · **Impact:** Medium · **Mitigation:** Strip characters unsafe on Windows, macOS and Linux; test downloads on all three | 12.4 Risks | Risk recorded in V51 |
| `R-04` | The finalise check feels like a gate · **Likelihood:** Medium · **Impact:** Low · **Mitigation:** Warnings only; Finalise anyway always available | 12.4 Risks | Risk recorded in V51 |

### Source text: risk notes written without IDs

| Source section | Text (as written in the source) |
|---|---|
| 12. Assumptions, constraints, dependencies and risks › 12.2 Constraints | - Figures, freezing, verification, share-link security and coach sharing unchanged (BR-51-02).<br>- Archive before delete for final reports; only drafts may be deleted, as today.<br>- No book text or Elon Musk name in the interface. |

## 11. Project Team

### Source text: stakeholders and personas of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| 5. Stakeholders and user personas › 5.1 Stakeholders | **Role:** Sponsor · **Interest:** Value of the product · **Named person:** To be named<br>**Role:** Product owner · **Interest:** Decides scope · **Named person:** To be named (Q-51-1)<br>**Role:** Design reviewer · **Interest:** Screens, accessibility, usability test · **Named person:** To be named<br>**Role:** Khmer reviewer · **Interest:** Khmer wording, Khmer file names · **Named person:** To be named<br>**Role:** Developer · **Interest:** Builds and tests · **Named person:** Dev |
| 5. Stakeholders and user personas › 5.2 Personas | **Persona:** **Planner, writing** · **Goal:** Write this month's commentary in ten minutes · **What V51 gives them:** Guided sections, notes only for goals that need one, one Suggest button, safe autosave<br>**Persona:** **Planner, sharing** · **Goal:** Share with a manager and a coach, and stay in control · **What V51 gives them:** One **Who can see this** panel: links, coach, views, stop<br>**Persona:** **Planner, looking back** · **Goal:** Find a past report; see the trend · **What V51 gives them:** Series view and a trend across final reports<br>**Persona:** **Reader / Coach** · **Goal:** Read what they were sent · **What V51 gives them:** Unchanged views; better file names |

## 12. Project Sign Off Sheet

### Register of open questions and open items from the source BRDs

6 items; version state: Built.


| ID | Question and answer (as written in the source) | Source section | Current status |
|---|---|---|---|
| `Q-51-1` | Who is the named product owner? · **Proposed answer:** Needed before sign-off | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-51-2` | Should series be automatic only, or can the user move a report between series? · **Proposed answer:** Automatic, plus Move to series (Should) | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-51-3` | Should the trend include reports in progress (live figures)? · **Proposed answer:** No, final reports only | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-51-4` | May file names keep non-Latin letters (RM-FR-38 changed)? · **Proposed answer:** Yes | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-51-5` | Are the KPI targets in §11 acceptable? · **Proposed answer:** Confirm after the phase 1 baseline | 13. Open questions | Proposed answer; product owner to confirm |
| `Q-51-6` | Should goal notes also show goals with a new blocker since the last report? · **Proposed answer:** Yes, if the report has a comparison | 13. Open questions | Proposed answer; product owner to confirm |

### Source text: sign-off sections and open-question notes of each BRD version

| Source section | Text (as written in the source) |
|---|---|
| Sign-off | **Role:** Sponsor<br>**Role:** Product owner<br>**Role:** Design reviewer<br>**Role:** Khmer reviewer |
