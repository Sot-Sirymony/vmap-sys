# UAT checklist – Management Report as a briefing (V50)

For the acceptance criteria in BRD 50.0.0 (AC-50-01 to AC-50-13). No migration. One server change: the report
responses carry `executiveSummary`, and `GET /reports/saved/{id}/preview` is new. Account **Planner** with a dream
D-002 that has 3 goals on track, 2 at risk and 1 off track, a final report from last month on D-002 (English, sections
Commentary, Goal health, What changed) and a coach in an active cohort. A second account with no reports. Check in
English and Khmer, light and dark, in every interface style, on a laptop (1280 px) and a phone (360 px). Run the
usability test in `docs/UX_TEST_REPORT.md` before and after.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-50-01 | Open the Management Report on D-002, compared with last month's final report | It starts with **In short** (the same sentences as the PDF and deck), then **What changed** since last month | `ManagementReportPage.test.tsx` (fr50_02_03, rmFr32), `ReportBriefingFlowTests` | ☐ |
| AC-50-02 | Read the **Goals by health** tile → **What do these mean?** | "3 on track · 2 at risk · 1 off track"; each health explained in words | `ManagementReportPage.test.tsx` (fr50_04) | ☐ |
| AC-50-03 | Second account: open the report | "Compare with your last final report to see what changed", with a chooser that is empty and says "No final report on this scope yet" | `ManagementReportPage.test.tsx` (fr50_02_03) | ☐ |
| AC-50-04 | On D-002, press **Prepare a report** | A report in progress opens with the four-step panel; step 1 shows D-002 and the period I was looking at | `ManagementReportPage.test.tsx` (fr50_09_12), `SavedReportPage.test.tsx` (fr50_09) | ☐ |
| AC-50-05 | Steps 1 to 3 done → Send → **PDF** | Asked to finalise first ("The figures will be fixed on {date}"); after confirming, the PDF downloads and step 4 shows **Done** | `SavedReportPage.test.tsx` (fr50_09 Send) | ☐ |
| AC-50-06 | A report in progress → **Preview as reader** | Exactly the reviewer's view for the ticked sections; afterwards the Share card lists no new link | `SavedReportPage.test.tsx` (fr50_10), `ReportBriefingFlowTests` (preview) | ☐ |
| AC-50-07 | Reminder due → **Prepare this month's report** | The new report has D-002, this month, the same sections and language, compared with last month's final report; the four steps are open | `ReportReminderNotice.test.tsx` | ☐ |
| AC-50-08 | Look at the Vision Map tabs → **Reports** | Map, Timeline, Management Report, Reports; reports in progress first, each with **Continue** | `VisionMapTabs.test.tsx`, `SavedReportsPage.test.tsx` | ☐ |
| AC-50-09 | The live report: look for Export | No Export tab; a line says "To send this, use Prepare a report." | `ManagementReportPage.test.tsx` (FR-50-11) | ☐ |
| AC-50-10 | Any report → **Charts** | Each chart appears once, each with its summary and **Show as table**; Charts is open again next time | `ManagementReportPage.test.tsx` (fr50_05) | ☐ |
| AC-50-11 | Khmer: read the goal table | Target dates in the Khmer date format; no raw `2027-03-31` | `ManagementReportPage.test.tsx` (FR-50-06) – Khmer manual | ☐ |
| AC-50-12 | 360 px: open the report and a report in progress | One column, no sideways scroll; tiles two per row; the goal table as cards; **Prepare: n of 4 steps done** opens the steps full screen | manual | ☐ |
| AC-50-13 | Open a share link to the final report | Starts with the executive summary, then your words and what changed (if shared); nothing that was not shown before | `ReportBriefingFlowTests`, `SharedReportPage.test.tsx` | ☐ |

Also check:

- An existing final report from before V50 still says it is verified, and its PDF, deck and Excel download as before
  (the PDF now opens with the summary sentences, then your words, what changed, goal health, then the figures).
- **Change** on the scope line: scope, period, compare with, then **More filters**. A chip per extra filter; × removes
  it. **Reset filters** clears them all.
- Needs attention: **Open task / Open step / Open goal** opens the record drawer and the report stays open; **Resolve**
  still opens the Obstacles page.
- The Reports tab shows "Drafts are now called In progress…" until 12 Jan 2027, then no more.
- **Not this time** on the reminder hides it until next week or next month; the Dashboard and Reports tab agree.
- **Hide steps** hides the panel; it stays hidden on other reports until **Prepare: n of 4 steps done** is pressed, and
  it comes back when a report is opened from Prepare a report or Continue.
- The Export tab of a report (in progress or final) still works as before, including the download history.
- Coach view: a shared report starts with the executive summary; the coach never sees reports in progress.
- Axe on `/vision-map/report`, `/vision-map/reports`, `/vision-map/reports/{id}` (with the panel and the preview
  open) in light and dark: no violations. Each step says "Done" or "To do" in text.
