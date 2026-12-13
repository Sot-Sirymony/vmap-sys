# BRD – Saved reports: write, finalise, share and look back with ease (user experience)

Dec 12, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Vision Map **Saved reports** user experience |
| Version | 51.0.0 – Draft |
| Date | 12 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-51-1) |
| Parent documents | BRD 19 (saved reports, RM-FR-16 to RM-FR-51), [BRD 50](VMS_BRD_V50.0.0.md) (Management Report UX: Reports tab, In progress / Final, Prepare a report panel, preview as reader, start from last time), BRD 9 (coach access, D-6), BRD 23 (D-23-3) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 51.0.0 | First draft. BRD 50 set the path **into** a saved report (Prepare a report). V51 improves life **inside** saved reports: the list as a history, one report's page, writing the commentary, finalising, managing who it is shared with, and looking back across months. It changes no figure, freeze, verification, sharing or privacy rule | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has with their saved reports. Each requirement names the
quality it serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Does the user know what state a report is in, what to do next, and who can see it? | E |
| **Efficient** | How much effort to write the commentary, finalise, share, and find last quarter's report? | F |
| **Pleasant** | Does writing feel safe (nothing lost) and sharing feel under control? | P |
| **Useful** | Does the history of reports show the user and their reader how the plan moved over time? | U |

### 1.2 Evidence and assumptions

No usage data exists. This BRD rests on:

- **A heuristic review as built** (12 Dec 2026): `SavedReportsPage.tsx` (the list), `SavedReportPage.tsx` (one report),
  `ReportCommentaryCard.tsx`, `ReportShareCard.tsx`, `ReportCoachShareCard.tsx`, `ReportExportHistory.tsx`,
  `ReportReminderNotice.tsx` and `SavedReportService.java` (names, file names, copy). Each problem in §3.1 points at
  what the screens do today.
- **BRD 50 is assumed built first.** Where V50 already covers a point (tab name, state words, the four-step panel,
  preview, start from last time), V51 does not repeat it; §4.2 lists them.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline test (Q-51-5).

Assumption A-01: the main user keeps one **report series**: one report a month (sometimes weekly) on the same scope,
for the same reader, building up 6 to 24 reports over time.

---

## 2. Executive summary

Saved reports are strong underneath: drafts with live figures, final reports with frozen and verified figures,
commentary in four sections plus notes per goal, rule-based and AI drafting, PDF / PowerPoint / Excel with a download
history, expiring share links with view counts, and sharing with a coach. Using them is harder than it needs to be:

- **The list is a table, not a history.** Eight columns (name, code, report on, period, status, compared with, last
  changed, finalised on). It does not show who a report is shared with, does not group a monthly series, and offers no
  way to see progress across reports.
- **One report's page puts sharing before the report.** For a final report, the Share card and the Coach card sit
  above the tabs; five header buttons (All saved reports, Finalise, New report from this, Archive, Delete draft) have
  nearly equal weight; the name is an always-open text field with a Rename button.
- **Writing is a wall of boxes.** Four large text areas in two columns, plus one note box **for every goal** in scope.
  "Suggest a draft" and "Draft with AI" sit side by side with no difference explained. When a save fails, the page says
  "Not saved, retry" but offers no button.
- **The commentary appears only on the Summary tab.** On Details or Export it is out of sight.
- **Sharing is in two cards**, with link rules ("not shown again", expiry, sections) learnt by trial.
- **Small rough edges**: exported file names keep only English letters and digits, so a report named in Khmer loses its
  name; the download history shows "English" or "ខ្មែរ" without translation; the verification warning ("Its stored
  figures may have been changed") alarms without saying what to do.

V51 fixes these in three phases: **a page that reads well** (layout, actions, writing), **share with control**, then
**history across reports**, with phone, accessibility and close-out at the end.

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 12 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | List | Eight columns; Compared with shows a code; nothing shows sharing (links, coach) or downloads | E, U |
| P-02 | List | No grouping by series (same scope, consecutive periods); finding "the March report for Dream D-002" means searching names | F |
| P-03 | List | No view of how headline figures moved across final reports | U |
| P-04 | Report page header | Five buttons of similar weight; Archive next to Finalise; Delete draft in red in the header | E, P |
| P-05 | Report page | The name is an always-visible input with a Rename button, even on a final report | P |
| P-06 | Report page | On a final report, Share and Coach cards sit above the report tabs, pushing the report down | U |
| P-07 | Draft settings | The full controls card (scope, period, five filters, compare) sits on the page; each change saves at once; a scope change silently drops the comparison | E, P |
| P-08 | Commentary | Four sections × 4-line boxes in two columns, then a note box for every goal (20+ boxes for a large scope) | F |
| P-09 | Commentary | **Suggest a draft** (rules) and **Draft with AI** side by side, unexplained; both fill only empty sections, which is not said | E |
| P-10 | Commentary | "Not saved, retry" with no retry action; leaving the page with unsaved text gives no warning | P |
| P-11 | Commentary | Visible only on the Summary tab | E |
| P-12 | Finalise | A confirm says figures will be frozen; it does not warn when the commentary is empty or the comparison is missing | U |
| P-13 | Sharing | Two cards (link, coach); link state, expiry, sections and view counts in a long list; the link is shown once (security), which surprises users | E, P |
| P-14 | Files | File names keep only `A–Z a–z 0–9 _ -` (`SavedReportService.fileName`); Khmer names are lost | P |
| P-15 | Download history | "English" / "ខ្មែរ" written directly, not translated; time shown as `HH:mm` only | P |
| P-16 | Verification | "This report could not be verified. Its stored figures may have been changed." No next step | E, P |
| P-17 | Phone | Header buttons wrap; two-column commentary; long share list | E |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | Writing and finalising a report is quick and safe | Test time; lost-text incidents (KPI-01, KPI-02) |
| OBJ-02 | The user always knows who can see a report | Test question (KPI-03) |
| OBJ-03 | Reports become a useful history | Test task: find last quarter's report and say how progress moved (KPI-04) |
| OBJ-04 | The saved reports experience feels clear | SUS (KPI-05) |

---

## 4. Scope

### 4.1 In scope

- The Reports list (V50 name), one saved report's page, commentary writing, finalising, share links, coach sharing,
  download history, file names, archive / restore / delete, the verification message.

### 4.2 Out of scope

Already covered by BRD 50 (not repeated): the tab name **Reports**, the words **In progress / Final**, the **Prepare a
report** four-step panel, **Preview as reader**, **start from last time**, the reminder, export only from saved
reports.

Removed under step 2 (see §7.6):

- Editing a final report's figures or commentary.
- Comments from readers on shared reports.
- Re-showing a share link after it was created.
- Emailing reports from VMS.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope | To be named (Q-51-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording, Khmer file names | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V51 gives them |
| --- | --- | --- |
| **Planner, writing** | Write this month's commentary in ten minutes | Guided sections, notes only for goals that need one, one Suggest button, safe autosave |
| **Planner, sharing** | Share with a manager and a coach, and stay in control | One **Who can see this** panel: links, coach, views, stop |
| **Planner, looking back** | Find a past report; see the trend | Series view and a trend across final reports |
| **Reader / Coach** | Read what they were sent | Unchanged views; better file names |

---

## 6. Current-state vs future-state journey

| Moment | Current state (with V50) | Future state (V51) |
| --- | --- | --- |
| Open Reports | Table of 8 columns | **Series cards**: one card per series (scope + cadence) with its latest report, state, who can see it, and **Open** / **Continue**; **All reports** table with 5 default columns (name, period, state, shared, last changed) |
| Look back | Open reports one by one | **Trend** in a series: overall progress, on track / at risk / off track, overdue and blocked, per final report, as a small table with a chart |
| Open a report | Share cards above, five buttons | Report first. Header: state line, one main action (**Continue preparing** for in progress; **Share or download** for final) and a **⋯** menu (Rename, New report from this, Archive, Delete draft) |
| Settings of a draft | Full controls card | The V50 scope line with **Change**; a scope change that drops the comparison asks first |
| Write | 4 boxes + a box per goal | One column, sections in order, each with a one-line prompt; **Goal notes** lists only goals off track, at risk or changed since last time, with **Add a note for another goal** |
| Suggest | Two buttons | One **Suggest text** menu: "From your plan (no AI)" and "With AI" (when on); says "fills empty sections only" and offers **Replace this section** per section |
| Save | "Not saved, retry" | "Not saved. **Try again**"; leaving with unsaved text asks first; "Saved 12:04" after success |
| Where commentary shows | Summary tab only | A **Commentary** tab beside Summary, Details and Export, plus the summary card as today |
| Finalise | One confirm | A short check: commentary filled? comparison set? preview seen? Each with a link; **Finalise anyway** stays possible |
| Share | Two cards above the report | **Who can see this** panel (a tab or side panel): links (state, views, last viewed, ends, sections, Stop), coach (on / off), downloads; **Create link** keeps today's once-only rule and says so before creating |
| Files | Khmer names lost | File names keep Khmer letters (and other letters), still safe for every operating system |
| Verify | Alarming text | "We could not confirm these figures are unchanged since {date}. Sharing is off for this report. Make a new report from your plan to share current figures." with **New report from this** |

---

## 7. Business requirements

The five-step method is applied to the saved-report UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-51-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the user |
| BR-51-02 | No change alters figures, freezing, verification, share-link security (token shown once, expiry, stop), coach sharing rules or D-23-3 | Product owner (RM-FR-46 to 51, D-6) | Trust in reports |
| BR-51-03 | Today's screens are tested with five users before changes ship, and again after | Design reviewer | Measure first |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-51-04 | Remove the always-open rename field and the second-row buttons; actions go in one menu | Design reviewer | P-04, P-05 |
| BR-51-05 | Remove note boxes for goals that need no note from first view | Planner | P-08 |
| BR-51-06 | Remove the two-button suggest choice | Planner | P-09 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-51-07 | The report comes first on its page; sharing lives in one panel | Planner | P-06, P-13 |
| BR-51-08 | The list shows series and who can see each report | Planner | P-01, P-02 |
| BR-51-09 | Messages say what happened and what to do next (verification, save errors) | Design reviewer | P-10, P-16 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-51-10 | A trend across a series' final reports, without opening each | Planner | P-03 |
| BR-51-11 | A finalise check that catches a missing commentary or comparison before freezing | Planner | P-12 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-51-12 | Reports are grouped into series automatically (same scope; reports made with New report from this or Prepare this month's report) | Planner | P-02 without manual tagging |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Edit a final report | Breaks the freeze and verification design (RM-FR) | – |
| Reader comments on shared links | A new channel, sign-in and moderation question | Readers ask to reply in VMS |
| Show a share link again | A security choice (token shown once) | – |
| Folders or tags for reports | Series grouping covers the need | Users keep several unrelated series |
| Compare any two reports side by side | The trend table and "What changed" (vs last final) cover the main need | Users ask for it after V51 |
| Extend a link's expiry | Simpler to make a new link; avoids long-lived links | Readers lose access too often |

Kept, but **simplified**: the trend shows four figures only (overall progress, health split, overdue, blocked).

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-51-01 | **Series**: a report belongs to the series of the report it was made from (New report from this, Prepare this month's report) or, failing that, to the series of reports with the same scope. The list shows one card per series: scope, cadence (monthly / weekly / mixed), latest report with its state, period and who can see it, count of reports, **Open** (final) or **Continue** (in progress) | F, U | 8, 12 | Must |
| FR-51-02 | **All reports table**: five default columns (name, period, state, shared, last changed); code, compared with and finalised on available under **Columns**. Filter by state, scope and shared (link, coach, none); search as today | E | 8 | Must |
| FR-51-03 | **Shared column**: "Link · 3 views", "Coach", "Link and coach", or "Not shared"; an expired or stopped link does not count | E | 8 | Must |
| FR-51-04 | **Trend**: in a series, a table and line chart of its final reports by period: overall progress, on track / at risk / off track counts, overdue tasks, blocked tasks, from each report's frozen figures. The chart has a text summary and View as table | U | 10 | Must |
| FR-51-05 | **Report page layout**: header with the state line ("In progress · figures update until you finalise" or "Final · figures fixed on {date}"), one main action (**Continue preparing** opens the V50 panel; **Share or download** opens Who can see this) and a **⋯** menu: Rename, New report from this, Archive / Restore, Delete draft (in progress only). The report tabs come straight after the header | E, P | 4, 7 | Must |
| FR-51-06 | **Rename** opens a small dialog with the name; final reports can still be renamed (as today) | P | 4 | Must |
| FR-51-07 | **Scope change guard**: on a report in progress, changing scope when a comparison is set asks "This drops the comparison with {name}. Change anyway?" | P | 9 | Must |
| FR-51-08 | **Commentary tab**: the report gains a Commentary tab (with Summary, Details, Export); Summary keeps the read-only commentary card at the top | E | 7 | Must |
| FR-51-09 | **Guided writing**: sections in one column, in reading order (Highlights, Risks and issues, Decisions and support needed, Focus for next period), each with a one-line prompt and a character count near the limit (2,000) | F, P | 5 | Must |
| FR-51-10 | **Goal notes on demand**: the goal notes list shows goals that are off track, at risk, or changed since the compared report; **Add a note for another goal** picks from the rest. Notes already written always show | F | 5 | Must |
| FR-51-11 | **Suggest text**: one menu with "From your plan (no AI)" and, when AI is available, "With AI (uses your AI allowance)". It fills empty sections only and says so; each filled section shows Suggested (as today) and **Replace with a suggestion** for a section that already has text | E | 6 | Must |
| FR-51-12 | **Safe saving**: the save state reads "Saving…", "Saved {time}", or "Not saved. **Try again**" (a button that saves now). Leaving the page, or closing the tab, with unsaved changes asks first | P | 9 | Must |
| FR-51-13 | **Finalise check**: the finalise dialog lists three checks with links: commentary written (or "Nothing needed" ticked), compared with a final report (when one exists in the series), previewed as reader. Unmet checks are warnings; **Finalise anyway** and **Finalise** both freeze as today | U | 11 | Must |
| FR-51-14 | **Who can see this** panel: one place, opened from the main action and from a **Sharing** tab: (a) share links with state, made / ends / last viewed dates, view count, sections, **Stop**; (b) coach sharing on / off with what the coach sees; (c) download history. Before **Create link**: "You can copy this link only once, now. If you lose it, stop it and make a new one." | E, P | 7 | Must |
| FR-51-15 | **Sharing on a report in progress**: the panel explains "Share once the report is final" with **Finalise** (RM-FR-46 unchanged) | E | 7 | Must |
| FR-51-16 | **File names in any language**: file names keep letters and digits of any script (Unicode letters and numbers), replace spaces with `_`, drop characters unsafe on Windows, macOS and Linux, and keep the 80-character limit and the date suffix (RM-FR-38 updated) | P | 9 | Must |
| FR-51-17 | **Download history**: language names through `tr()`; date and time with `formatDate` in the user's language | P | 9 | Must |
| FR-51-18 | **Verification message**: the plain text in §6 with **New report from this**; sharing stays off (unchanged) | E, P | 9 | Must |
| FR-51-19 | **Archive and delete clarity**: Archive says what stops (links, coach) as today and that the report stays in the series as archived; Delete draft says the draft and its commentary are removed and the series is unaffected | P | 9 | Should |
| FR-51-20 | **Phone (below 600 px)**: series cards; the report header with one main action and ⋯; commentary one column; Who can see this as a full-screen panel | E | 7 | Must |
| FR-51-21 | **Usability test**: `docs/UX_TEST_SAVED_REPORTS.md`, five tasks (write and finalise this month's commentary; share with your manager for 30 days and your coach; tell who can see last month's report; find March's report and say how progress moved since; recover from a failed save), five users before (phase 1) and after (phase 3) | U | 3 | Must |
| FR-51-22 | Docs: `UAT_V51.md`, user guide (Reports), API (series and trend), CHANGELOG, `km-review-v51.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-51-01 | Performance | The Reports list with 200 reports and series loads in under 1 s; a 24-report trend in under 1 s, from stored figures only |
| NFR-51-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Save state and Try again announced; the leave-page warning uses the browser's own dialog or an accessible one; the trend chart has a table |
| NFR-51-03 | Trust | Frozen figures are read, never recomputed, for the trend; verification still runs on every view |
| NFR-51-04 | Privacy | Who can see this shows the user's own links and coach share only; readers and coaches see nothing new; admins never see plan data (D-23-3) |
| NFR-51-05 | Security | Share-link tokens are still shown once and stored hashed; series and trend endpoints are user-scoped (404 otherwise) and in the access sweep |
| NFR-51-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-51-01 – Find and follow a series** (Planner, looking back)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-51-01 | Six monthly reports on Dream D-002, each made from the previous one | I open Reports | One series card "D-002 · Monthly · 6 reports", latest state and who can see it |
| AC-51-02 | That series | I open its trend | A table and chart of the five final reports' progress, health split, overdue and blocked, by month |
| AC-51-03 | A report shared by link (3 views) and with my coach | I look at the All reports table | Its Shared column says "Link and coach · 3 views" |

**US-51-02 – Write safely** (Planner, writing)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-51-04 | A report in progress on 12 goals, 3 at risk | I open Commentary | Four sections in one column; goal notes show the 3 at-risk goals, with Add a note for another goal |
| AC-51-05 | Empty Highlights, written Risks | I choose Suggest text → From your plan | Highlights is filled and marked Suggested; Risks is unchanged and offers Replace with a suggestion |
| AC-51-06 | The network fails while saving | – | "Not saved. Try again"; pressing it saves; leaving before it saves asks me first |

**US-51-03 – Finalise with confidence** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-51-07 | Empty commentary and no comparison, while a final report exists in the series | I choose Finalise | The dialog shows both as warnings with links; Finalise anyway freezes the report |

**US-51-04 – Control who sees it** (Planner, sharing)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-51-08 | A final report | I open Who can see this | Links, coach sharing and downloads are in one place; Create link warns the link is shown once |
| AC-51-09 | A report in progress | I open Who can see this | It says to finalise first, with Finalise |
| AC-51-10 | A final report | I open its page | The report tabs come straight after the header; no share card above them |

**US-51-05 – Files and messages in my language** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-51-11 | A report named "របាយការណ៍ ខែធ្នូ" | I download the PDF | The file name keeps the Khmer words, with `_` for spaces and the date suffix |
| AC-51-12 | Khmer is the language | I read the download history | Language names and dates are in Khmer |
| AC-51-13 | A report that failed verification | I open it | The plain message and New report from this; sharing stays off |

**US-51-06 – Phone** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-51-14 | A 360 px screen | I open Reports and a report | Series cards; one main action and ⋯; no sideways scroll |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-51-5).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Time to write a 4-section commentary with suggestions and finalise | Usability test | Under 8 minutes for 4 of 5 users |
| KPI-02 | Test users who lose typed text | Usability test | 0 |
| KPI-03 | Test users who correctly say who can see a given report | Usability test | 5 of 5 |
| KPI-04 | Test users who find a 3-month-old report and describe the change in progress | Usability test | 5 of 5 within 1 minute |
| KPI-05 | System Usability Scale (SUS) for saved reports | Usability test | 75 or more |
| KPI-06 | Final reports finalised with empty commentary | Database counts | 50% fewer than the baseline |
| KPI-07 | V51 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | Users keep series as described in §1.2 |
| A-02 | Series can be derived from existing data (copy source and scope) with one new optional column, `series_id`, filled for existing reports by a migration |
| A-03 | Frozen figures of final reports hold everything the trend needs |

### 12.2 Constraints

- Figures, freezing, verification, share-link security and coach sharing unchanged (BR-51-02).
- Archive before delete for final reports; only drafts may be deleted, as today.
- No book text or Elon Musk name in the interface.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | BRD 50 built (Reports tab, states, Prepare panel, preview) |
| DEP-02 | Five test participants and a design reviewer, phases 1 and 3 |
| DEP-03 | Khmer reviewer, including Khmer file names on Windows and macOS |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Series grouping puts a report in the wrong series | Medium | Low | **Move to series** in the ⋯ menu (Should); grouping never changes the report itself |
| R-02 | Hiding goal notes hides a note the user wanted | Low | Medium | Written notes always show; Add a note for another goal lists all goals |
| R-03 | Unicode file names break on some systems | Low | Medium | Strip characters unsafe on Windows, macOS and Linux; test downloads on all three |
| R-04 | The finalise check feels like a gate | Medium | Low | Warnings only; Finalise anyway always available |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-51-1 | Who is the named product owner? | Needed before sign-off |
| Q-51-2 | Should series be automatic only, or can the user move a report between series? | Automatic, plus Move to series (Should) |
| Q-51-3 | Should the trend include reports in progress (live figures)? | No, final reports only |
| Q-51-4 | May file names keep non-Latin letters (RM-FR-38 changed)? | Yes |
| Q-51-5 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |
| Q-51-6 | Should goal notes also show goals with a new blocker since the last report? | Yes, if the report has a comparison |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's screens (FR-51-21); report page layout, rename dialog, scope guard (FR-51-05 to 07); Commentary tab, guided writing, goal notes on demand, Suggest text, safe saving (FR-51-08 to 12); download history, verification message (FR-51-17, 18) | Baseline, then the page people spend most time on |
| 2 | Finalise check (FR-51-13); Who can see this, sharing on a report in progress (FR-51-14, 15); file names (FR-51-16); archive and delete clarity (FR-51-19) | Finalising and sharing |
| 3 | Series (migration adding `series_id`, backfilled), series cards, All reports table, Shared column, trend (FR-51-01 to 04); phone (FR-51-20); second test; UAT, Khmer, user guide, API, CHANGELOG (FR-51-21, 22) | History across reports, then measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
