# BRD – Management Report: from "how is my plan?" to a report someone can read (user experience)

Dec 12, 2026

## 1. Document control

| Item | Value |
| --- | --- |
| Document | Business Requirements Document (BRD) – Vision Map **Management Report** user experience |
| Version | 50.0.0 – Draft |
| Date | 12 Dec 2026 |
| Author | BA (drafted with Claude Code) |
| Requested by | Product owner – **name to be filled in** (Q-50-1) |
| Parent documents | BRD 18 (Management Report, MR-FR), BRD 19 (saved reports, commentary, sharing, compare, RM-FR), BRD 37 (Vision Map tabs), BRD 38.5 (helpers in the report), [BRD 46](VMS_BRD_V46.0.0.md) to [BRD 49](VMS_BRD_V49.0.0.md) (UX method) |
| Approvers | Sponsor, Product owner, Design reviewer, Khmer reviewer |

| Version | Change | Author |
| --- | --- | --- |
| 50.0.0 | First draft. V47 to V49 improved the Tree and the Timeline. V50 does the same for the **Management Report** and **Saved reports** tabs: understanding the plan's health, preparing a report for a manager, sponsor, mentor or coach, and sharing it. It changes no figure, health rule, freeze rule or sharing rule | BA |

### 1.1 What "user experience" means here

User experience (UX) is the whole experience a person has with the report. Each requirement names the quality it
serves:

| Quality | Question it answers | Code |
| --- | --- | --- |
| **Easy** | Can the user read the plan's health and understand why, without help? | E |
| **Efficient** | How many steps from "my manager wants a monthly update" to a sent PDF or link? | F |
| **Pleasant** | Does it feel like a clear briefing, not a dashboard of numbers? | P |
| **Useful** | Does the reader learn what changed, what is at risk, and what the user will do next? | U |

### 1.2 Evidence and assumptions

No usage data exists for the report. This BRD rests on:

- **A heuristic review as built** (12 Dec 2026): `ManagementReportPage.tsx`, the `components/report/` folder (Summary
  about 540 lines, Controls, Details, Export, Share, Commentary, Compare, Reminder), `SavedReportsPage.tsx`,
  `SavedReportPage.tsx` and the shared report view. Each problem in §3.1 points at what the screens do today.
- **No invented numbers.** Targets in §11 are proposals to confirm after a baseline usability test (Q-50-5).

Assumption A-01: the main user is the **Planner** who reports monthly (sometimes weekly) to one reader: a manager,
sponsor, mentor or coach. The reader spends two minutes on the report.

---

## 2. Executive summary

The Management Report already covers what a reader needs: progress, goal health with reasons, overdue and blocked
work, blockers, what changed since the last final report, commentary, PDF, PowerPoint and Excel export, share links
and sharing with a coach. But the experience is harder than the content:

- **Two places, two vocabularies.** The live report is one tab; **Saved reports** is another. A saved report is a
  **Draft** (figures still move) until it is **Finalised** (figures frozen), and only a final report can be compared
  with. Users have to learn this before they can send a monthly update.
- **Getting a report out takes many steps**: set the scope and period → Save as report → (new page) write commentary →
  Finalise → Export or Share. Nothing guides the order.
- **The most useful part is lowest.** "What changed" (the comparison) is near the bottom of the Summary, below tiles,
  charts, the health list and the period card.
- **Some figures are cryptic.** "Goals by health" shows `3 / 2 / 1`. What On track, At risk and Off track mean is
  written only inside **More detail → Goal details**.
- **Charts repeat.** Progress by goal and Open tasks by priority appear as bars in the Summary and again as charts
  under More detail.
- **The screen has no executive summary**, but every exported file starts with one, so the user cannot see the
  reader's first paragraph before sending.
- **Small rough edges**: the goal table shows target dates as raw ISO text; seven filters sit in one card above
  everything.

V50 fixes these in three phases: **read it** (a briefing-style Summary), **prepare and send it** (one guided path from
live report to sent PDF or link), then **phone, accessibility and close-out**. Figures, health rules, freezing,
verification, share-link security and D-23-3 stay exactly as they are.

---

## 3. Problem statement and business objectives

### 3.1 Problems (heuristic review, 12 Dec 2026)

| ID | Where | What happens today | Quality hurt |
| --- | --- | --- | --- |
| P-01 | Tabs | **Management Report** (live) and **Saved reports** are separate tabs; the live page's header has **Saved reports** and **Save as report** buttons too | E |
| P-02 | Words | Draft ("figures update until you finalise"), Final ("frozen"), Finalise, Compared with, "Since {name} ({code}), frozen {date}". Comparing needs a final report, said only in a hint | E |
| P-03 | Preparing | Scope and period → Save as report → saved report page → Commentary (or Suggest a draft / Draft with AI) → Finalise → Export tab or Share card. No checklist or order | F |
| P-04 | Summary order | Tiles → two warnings → progress and priority bars → goal health and Needs attention → This period → **What changed** → More detail | U |
| P-05 | Health tile | "Goals by health" value `{green} / {amber} / {red}`; the words are hidden from sight (screen-reader only label) | E |
| P-06 | Health meaning | "Off track: overdue, or a blocked task or critical blocker. At risk: …" appears only under More detail → Goal details | E |
| P-07 | Duplicates | Progress by goal and Open tasks by priority are drawn twice (Summary bars and More detail charts) | P |
| P-08 | Executive summary | Exports always include an executive summary (RM-FR); the screen shows none, so the user cannot check it | U |
| P-09 | Controls | Report on, Vision area, Dream, Priority, Owner, Goal health, Include completed, Period and Compare in one card above the report | F, P |
| P-10 | Dates | The goal table's Target date shows `2027-03-31` instead of the user's date format | P |
| P-11 | Two export places | The live report and each saved report both have an Export tab; which one the reader gets is unclear | E |
| P-12 | Reminder | "It is time to prepare your monthly report." On the Saved reports page it offers **New report from this** (a copy of the latest final report); everywhere else it only opens the list, and with no final report yet it sends the user to the live report | F |
| P-13 | Preview | Users cannot see what a reviewer or coach will see before sharing, except as a list ("What the reviewer sees") | P, U |
| P-14 | Phone | Tiles, charts and the goal table are wide; the controls card is long | E |

### 3.2 Business objectives

| ID | Objective | Measured by |
| --- | --- | --- |
| OBJ-01 | A user prepares and sends a monthly report quickly | Test time from start to sent (KPI-01) |
| OBJ-02 | The reader understands health and change at a glance | Test: reader answers three questions (KPI-02) |
| OBJ-03 | More reports get finalised and shared | Database counts: drafts never finalised; finals shared or exported (KPI-04, KPI-05) |
| OBJ-04 | The report feels clear | SUS (KPI-03) |

---

## 4. Scope

### 4.1 In scope

- The Management Report and Saved reports tabs, a saved report's page, the reminder notice, the share and coach
  cards, the export tab, the reviewer's shared view (read-only look only).
- Order, wording, controls, charts and phone layout of the Summary; the path from live report to sent report.

### 4.2 Out of scope (removed under step 2, see §7.6)

- New figures, new health rules or new chart types.
- Emailing reports from VMS, scheduled automatic sending.
- Editing exported PDF or PowerPoint layouts beyond the sections already offered.
- Team or multi-user reports.

---

## 5. Stakeholders and user personas

### 5.1 Stakeholders

| Role | Interest | Named person |
| --- | --- | --- |
| Sponsor | Value of the product | To be named |
| Product owner | Decides scope | To be named (Q-50-1) |
| Design reviewer | Screens, accessibility, usability test | To be named |
| Khmer reviewer | Khmer wording, exported files in Khmer | To be named |
| Developer | Builds and tests | Dev |

### 5.2 Personas

| Persona | Goal | What V50 gives them |
| --- | --- | --- |
| **Planner, checking** | "How is my plan?" in one minute | A briefing Summary: a few sentences, what changed, what needs attention |
| **Planner, reporting** | Send a monthly update to a manager | **Prepare a report**: one guided path, preview, send |
| **Reader** (manager, sponsor, mentor, through a link or file) | Understand status and asks in two minutes | The same briefing order in the shared view and files, health explained in words |
| **Coach** | Read a participant's shared reports | The same briefing order, read-only |
| **Planner on a phone** | Glance at health before a meeting | One-column Summary, compact controls |

---

## 6. Current-state vs future-state journey

| Moment | Current state (V49) | Future state (V50) |
| --- | --- | --- |
| Arrive | Controls card, then tiles | One line "Reporting on **All dreams** · **This month** · as of 12 Dec" with **Change**; the briefing below |
| Read | Tiles, bars, lists, then What changed | **Briefing** order: executive summary (as exported) → What changed (or "Compare with your last report" when none) → Needs attention → Goal health with reasons → key numbers → charts on demand |
| Health | `3 / 2 / 1` | "3 on track · 2 at risk · 1 off track", with **What do these mean?** beside it |
| Charts | Some twice | Each chart once, under **Charts** |
| Prepare | Save as report, then work it out | **Prepare a report** → a four-step panel: 1 What it covers (scope, period, compare with) → 2 Your words (commentary, Suggest a draft) → 3 Check (preview as the reader sees it) → 4 Send (Finalise and choose PDF, PowerPoint, Excel, link or coach) |
| Words | Draft, Final, Finalise, frozen | **In progress** (figures still update) and **Final** (figures fixed on {date}); one line explains it where it matters |
| Reports list | A separate tab with its own export | **Reports** tab: drafts first with **Continue**, then finals; export and share live only on a report, the live page links to "Prepare a report" |
| Reminder | Links to the list | **Prepare this month's report** opens a new draft with last time's scope, sections and compare already set |
| Preview | A list of what the reviewer sees | **Preview as reader** shows the shared view exactly, before a link or coach share is created |
| Phone | Wide | One column; tiles two per row; tables become cards |

---

## 7. Business requirements

The five-step method is applied to the report's UX: question, delete, simplify, accelerate, then automate.

### 7.1 Step 1 – Question every requirement

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-50-01 | Every change names the UX quality it serves (§1.1) | Product owner | Keeps the work about the reader and the user |
| BR-50-02 | No change alters a figure, a health rule, freezing, verification of stored figures, share-link security or what a reviewer or coach may see (D-23-3, RM-FR-47) | Product owner | UX must not change meaning or trust |
| BR-50-03 | Today's report is tested with five users before changes ship, and again after | Design reviewer | Measure first |

### 7.2 Step 2 – Delete

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-50-04 | Remove duplicate charts | Design reviewer | P-07 |
| BR-50-05 | Remove export from the live report; export happens from a report being prepared | Product owner | P-11: one place, and every file matches a stored report |
| BR-50-06 | Remove the always-open controls card | Planner | P-09 |

### 7.3 Step 3 – Simplify

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-50-07 | The Summary reads like a briefing, in the order a reader needs | Reader | P-04, P-08 |
| BR-50-08 | Plain words for the report's states and health | Khmer reviewer | P-02, P-05, P-06 |
| BR-50-09 | One Reports tab instead of two report places | Design reviewer | P-01 |

### 7.4 Step 4 – Accelerate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-50-10 | One guided path from live report to sent report | Planner | P-03 |
| BR-50-11 | The reminder opens a ready draft | Planner | P-12 |

### 7.5 Step 5 – Automate

| ID | Requirement | Requested by | Why |
| --- | --- | --- | --- |
| BR-50-12 | A new report starts from the last one's scope, period length, sections, language and compare choice | Planner | Every month is set up once |

### 7.6 The method applied to this BRD

Candidates questioned and **deleted** before drafting:

| Candidate | Why it was deleted | Can come back if |
| --- | --- | --- |
| Email the report from VMS | Needs a sending service and consent; the link and files already travel by the user's own email | Users ask to send from VMS |
| Scheduled automatic reports | Sending without the user's words and check defeats the commentary and freeze design (BRD 19) | Readers ask for a fixed weekly digest |
| New charts (burn-down, forecast) | No reader asked; more charts work against the briefing | A sponsor names one |
| Drag-and-drop report designer | Sections on/off (RM-FR-39) is enough | – |
| A third report state | Two states (in progress, final) cover the freeze rule | – |

Kept, but **simplified**: the guided path is a side panel with four steps, not a separate wizard page.

---

## 8. Functional requirements

| ID | Requirement | Serves | BR | Priority |
| --- | --- | --- | --- | --- |
| FR-50-01 | **Scope line**: under the tabs, one sentence "Reporting on {scope} · {period} · as of {date}" with **Change**, which opens the existing controls in a panel (scope, period, compare with, then **More filters**: priority, owner, health, include completed). Active extra filters show as chips with remove buttons | F, P | 6 | Must |
| FR-50-02 | **Executive summary on screen**: the Summary starts with the same 2 to 4 sentences the exports start with, from the same server text, in the user's language | U | 7 | Must |
| FR-50-03 | **Briefing order**: executive summary → What changed (or a one-line "Compare with your last final report to see what changed" with a chooser) → Needs attention → Goal health list with reasons → key numbers (tiles) → **Charts** (closed by default, each chart once) → Goal details table | U, E | 4, 7 | Must |
| FR-50-04 | **Health in words**: the health tile reads "{n} on track · {n} at risk · {n} off track" (zero parts left out); **What do these mean?** opens the existing definitions next to the tile and the goal health list | E | 8 | Must |
| FR-50-05 | **Charts once**: Progress by goal and Open tasks by priority appear once, inside Charts; each chart keeps its text summary and **View as table** | P | 4 | Must |
| FR-50-06 | **Dates**: every date in the report, the goal table and the saved reports list uses `formatDate` in the user's language | P | 8 | Must |
| FR-50-07 | **Reports tab**: the Vision Map tab **Saved reports** is renamed **Reports**: reports in progress first (with **Continue**), then final ones, newest first; search and archive as today | E | 9 | Must |
| FR-50-08 | **Plain states**: Draft is shown as **In progress** ("figures update until you finalise"); Final as **Final** ("figures fixed on {date}"); Finalise as **Finalise and fix the figures**. Stored values unchanged | E | 8 | Must |
| FR-50-09 | **Prepare a report**: the live report's main button. It creates a report in progress from the current scope and opens it with a **four-step panel**: 1 What it covers; 2 Your words (commentary per report and per goal, Suggest a draft / Draft with AI as today); 3 Check (preview as reader); 4 Send (Finalise, then PDF, PowerPoint, Excel, Share link, Share with my coach). Each step shows done / to do; steps can be done in any order except Send, which needs Finalise first, as today | F, U | 10 | Must |
| FR-50-10 | **Preview as reader**: shows the shared view (`SharedReportView`) of this report with the chosen sections, exactly as a reviewer or coach would see it, before any link is made | P, U | 10 | Must |
| FR-50-11 | **One export place**: the live report has no Export tab; it shows "To send this, use Prepare a report." Exports and shares happen from a report (in progress or final), as RM-FR rules allow today | E | 5 | Must |
| FR-50-12 | **Start from last time**: a new report takes the last report's scope, period length (shifted to the current period), sections, file language and compare (the last final report) | F | 12 | Must |
| FR-50-13 | **Reminder that helps**: wherever the reminder (weekly or monthly) shows, it offers **Prepare this month's report**, which creates the report with FR-50-12 applied (today's copy of the latest final report, extended to the first report when there is none) and opens the four-step panel, plus **Not this time** | F | 11 | Must |
| FR-50-14 | **Needs attention links**: each item opens its record in the drawer (V47 / V48) instead of leaving the report | F | 7 | Should |
| FR-50-15 | **Phone (below 600 px)**: one column; scope line with Change; tiles two per row; the goal table and Needs attention as cards; the four-step panel full screen | E | 7 | Must |
| FR-50-16 | **Shared view and files follow the briefing order** (executive summary, what changed, health, numbers) where the sections are included; no new content | U | 7 | Should |
| FR-50-17 | **Usability test**: `docs/UX_TEST_REPORT.md`, five tasks (say how the plan is doing; find what got worse since last month; prepare and send a PDF with a comment; share a link and check what the reader sees; read a shared report as a manager and answer three questions), five users before (phase 1) and after (phase 3) | U | 3 | Must |
| FR-50-18 | Docs: `UAT_V50.md`, user guide (Management Report, Reports), API (if any change), CHANGELOG, `km-review-v50.csv` | – | – | Must |

---

## 9. Non-functional requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-50-01 | Performance | The Summary shows its first content in under 1.5 s for 300 goals; opening Charts adds under 500 ms |
| NFR-50-02 | Accessibility | WCAG 2.2 AA in every interface style, light and dark, English and Khmer, at 360 px. Health never by colour alone (MR-FR-13); the four-step panel is a list with each step's state in text; charts keep text summaries |
| NFR-50-03 | Trust | Figures, freezing, verification ("could not be verified") and share-link rules unchanged; the preview never creates a link |
| NFR-50-04 | Privacy | The shared view and coach view show only what they show today (RM-FR-47, D-6); admins never see plan data (D-23-3) |
| NFR-50-05 | Consistency | The executive summary on screen and in files comes from one server source |
| NFR-50-06 | Quality | `mvn verify` (line ≥ 94%, branch ≥ 75%), frontend tests with `--testTimeout=20000`, the SonarQube gate, and the e2e suite (axe, phone) pass |

---

## 10. User stories and acceptance criteria

**US-50-01 – Understand my plan quickly** (Planner, checking)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-50-01 | A plan with a final report from last month | I open the Management Report | It starts with the executive summary, then What changed since last month |
| AC-50-02 | 3 goals on track, 2 at risk, 1 off track | I read the health tile | "3 on track · 2 at risk · 1 off track"; What do these mean? explains each in words |
| AC-50-03 | No final report yet | I open the report | A line says "Compare with your last final report to see what changed", with a chooser that is empty and says why |

**US-50-02 – Send a monthly report** (Planner, reporting)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-50-04 | The live report | I choose Prepare a report | A report in progress opens with the four-step panel; step 1 shows the scope I was looking at |
| AC-50-05 | Steps 1 to 3 done | I choose Send → PDF | I am asked to finalise first ("figures will be fixed on {date}"); after confirming, the PDF downloads and step 4 shows done |
| AC-50-06 | A report in progress | I choose Preview as reader | I see exactly the reviewer's view; no share link exists afterwards |
| AC-50-07 | Last month I reported on Dream D-002 in English with three sections | I choose Prepare this month's report from the reminder | The new report has D-002, this month, the same sections and language, compared with last month's final report |

**US-50-03 – Fewer places** (Planner)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-50-08 | The Vision Map tabs | I look | Map, Timeline, Management Report, Reports; Reports lists reports in progress first |
| AC-50-09 | The live report | I look for Export | There is no Export tab; a line points to Prepare a report |

**US-50-04 – Clear details** (Planner, Reader)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-50-10 | Any report | I open Charts | Each chart appears once, with View as table |
| AC-50-11 | Khmer is the language | I read the goal table | Target dates are in the Khmer date format |

**US-50-05 – Read it on a phone** (Planner on a phone)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-50-12 | A 360 px screen | I open the report | One column, no sideways scroll; the goal table shows as cards |

**Reader and coach** (read-only)

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC-50-13 | A reviewer opens a share link | – | The view starts with the executive summary and what changed (if included), and shows nothing that is not shown today |

---

## 11. Success metrics / KPIs

Baselines from the phase 1 test and from totals a developer counts on the database (no plan text, D-23-3). Targets are
proposals (Q-50-5).

| ID | KPI | Source | Proposed target |
| --- | --- | --- | --- |
| KPI-01 | Time to prepare and send a monthly PDF with one comment | Usability test | Under 4 minutes for 4 of 5 users |
| KPI-02 | Readers who answer "How is it going? What got worse? What does the user need?" from a shared report | Usability test | 5 of 5 within 2 minutes |
| KPI-03 | System Usability Scale (SUS) for the report | Usability test | 75 or more |
| KPI-04 | Reports left in progress for more than 30 days | Database counts | 50% fewer than the baseline |
| KPI-05 | Final reports shared or exported at least once | Database counts | 80% or more |
| KPI-06 | Raw dates or untranslated words in the report pages | Automated test | 0 |
| KPI-07 | V50 UAT cases with a recorded result; Khmer strings reviewed | UAT, km-review file | 100% |

---

## 12. Assumptions, constraints, dependencies and risks

### 12.1 Assumptions

| ID | Assumption |
| --- | --- |
| A-01 | The Planner reports to one reader, monthly (§1.2) |
| A-02 | The server's executive-summary text used by the exports can be returned with the report for the screen |
| A-03 | Users who exported from the live report today accept preparing a report first (Q-50-2) |

### 12.2 Constraints

- Figures, health rules, freeze and verification rules, share-link rules and coach sharing unchanged (BR-50-02).
- Archive before delete for final reports; in-progress drafts may still be deleted as today.
- Only one server change is expected: the executive summary returned with the report.

### 12.3 Dependencies

| ID | Dependency |
| --- | --- |
| DEP-01 | V47 / V48 record drawer for Needs attention links (FR-50-14, Should) |
| DEP-02 | Five test participants and a design reviewer, phases 1 and 3 |
| DEP-03 | Khmer reviewer, including the executive summary text in Khmer |

### 12.4 Risks

| ID | Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R-01 | Removing live export slows users who want a quick file | Medium | Medium | Prepare a report starts filled in; Send is two clicks after it (Q-50-2) |
| R-02 | Renaming Draft to In progress confuses users of V19 | Low | Low | One-line note on the Reports tab for 30 days |
| R-03 | The guided panel feels compulsory | Medium | Low | Steps in any order except Send; panel can be collapsed |
| R-04 | The on-screen executive summary differs from the file | Low | High | One server source (NFR-50-05); a test compares them |

---

## 13. Open questions

| ID | Question | Proposed answer |
| --- | --- | --- |
| Q-50-1 | Who is the named product owner? | Needed before sign-off |
| Q-50-2 | May export be removed from the live report, so every file comes from a stored report? | Yes |
| Q-50-3 | Rename the Saved reports tab to Reports? | Yes |
| Q-50-4 | Rename Draft to In progress in the interface (stored value unchanged)? | Yes |
| Q-50-5 | Are the KPI targets in §11 acceptable? | Confirm after the phase 1 baseline |
| Q-50-6 | Should Charts be open by default for users who opened them last time? | Yes, remembered in this browser |

---

## Implementation phases

Each phase builds backend and frontend together.

| Phase | Content | Why this order |
| --- | --- | --- |
| 1 | Usability test on today's report (FR-50-17); executive summary on screen (server field + UI) and briefing order (FR-50-02, 03); health in words, charts once, dates (FR-50-04 to 06); scope line (FR-50-01) | Baseline, then reading the report |
| 2 | Reports tab and plain states (FR-50-07, 08); Prepare a report with the four-step panel and preview (FR-50-09, 10); one export place (FR-50-11); start from last time and the reminder (FR-50-12, 13); drawer links (FR-50-14) | Preparing and sending |
| 3 | Phone (FR-50-15); shared view and files in briefing order (FR-50-16); second test; UAT, Khmer, user guide, CHANGELOG (FR-50-17, 18) | Measure and release |

## Sign-off

| Role | Name | Date | Signature |
| --- | --- | --- | --- |
| Sponsor | | | |
| Product owner | | | |
| Design reviewer | | | |
| Khmer reviewer | | | |
