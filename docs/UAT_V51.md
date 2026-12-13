# UAT checklist – Saved reports (V51)

For the acceptance criteria in BRD 51.0.0 (AC-51-01 to AC-51-14). One migration, `V120__report_series.sql`, adds
`management_reports.series_id` and fills it for existing reports (one series per scope). New endpoints:
`GET /reports/saved/series`, `GET /reports/saved/series/{seriesId}/trend`, `PUT /reports/saved/{id}/series`; the
report responses carry `seriesId` and `sharing`; `commentary-draft` takes `every=true`. Account **Planner** with the
data in `docs/UX_TEST_SAVED_REPORTS.md` §2. A second account with no reports. Check in English and Khmer, light and
dark, in every interface style, on a laptop (1280 px) and a phone (360 px). Run the usability test before and after.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-51-01 | Open **Reports** | One series card "Publish a study · Monthly · 6 report(s)", the newest report with its state and "Who can see it" | `ReportSeriesFlowTests` (ac51_01_02), `SavedReportsPage.test.tsx` (fr51_01) | ☐ |
| AC-51-02 | On that card press **Trend** | A chart of overall progress with a one-sentence summary and Show as table, and a table of the five final reports: progress, on track / at risk / off track, overdue, blocked, by month | `ReportSeriesFlowTests` (ac51_01_02), `SavedReportsPage.test.tsx` (fr51_04) | ☐ |
| AC-51-03 | All reports table, November's row | Shared says "Link and coach · 3 view(s)"; October's stopped link counts as Not shared | `ReportSeriesFlowTests` (ac51_03), `SavedReportsPage.test.tsx` (fr51_02_03) | ☐ |
| AC-51-04 | This month's report → **Commentary** tab | Four sections in one column with a prompt each; Goal notes show the 3 at-risk goals and the off-track one, with **Add a note for another goal** | `SavedReportPage.test.tsx` (fr51_09_10) | ☐ |
| AC-51-05 | Write Risks, leave Highlights empty → **Suggest text → From your plan (no AI)** | Highlights filled and marked Suggested; Risks unchanged, with **Replace with a suggestion** | `SavedReportPage.test.tsx` (RM-FR-28, fr51_11), `ReportSeriesFlowTests` (fr51_11) | ☐ |
| AC-51-06 | Turn the network off, type, leave the field | "Not saved." with **Try again**; closing the tab or following a link asks first; network on → Try again → "Saved hh:mm" | `SavedReportPage.test.tsx` (fr51_12) | ☐ |
| AC-51-07 | Empty commentary, no comparison, a final report in the series → **Finalise** | Both shown as warnings with **Write it** and **Choose a comparison**; **Finalise anyway** fixes the figures | `SavedReportPage.test.tsx` (fr51_13) | ☐ |
| AC-51-08 | A final report → **Share or download** | Who can see this: one sentence, links, coach, download buttons and history; Create link warns the link is shown once | `SavedReportPage.test.tsx` (rmFr46) | ☐ |
| AC-51-09 | A report in progress → **Sharing** tab | "Only you. Share once the report is final…" with **Finalise** | `SavedReportPage.test.tsx` (rmc18) | ☐ |
| AC-51-10 | Open a final report | The tabs come straight after the header; no share card above them | `SavedReportPage.test.tsx` (rmFr46) | ☐ |
| AC-51-11 | Rename a report to "របាយការណ៍ ខែធ្នូ" → download the PDF on Windows, macOS and Linux | The file is `របាយការណ៍_ខែធ្នូ_{date}.pdf` and opens on each | `SavedReportRulesTest`, `ReportSeriesFlowTests` (fr51_16) – OS check manual | ☐ |
| AC-51-12 | Khmer → Sharing tab → Download history | "PDF · ខ្មែរ · 18 វិច្ឆិកា 2026 09:30" | `SavedReportPage.test.tsx` (rmc18) – Khmer manual | ☐ |
| AC-51-13 | A final report that fails its check (developer edits its stored checksum on a test database) | "We could not confirm these figures are unchanged since {date}. Sharing is off…" with **New report from this**; Create share link disabled | `SavedReportPage.test.tsx` (verify), `ReportShareFlowTests` | ☐ |
| AC-51-14 | 360 px: Reports, then a report | Series cards one per row; header with one main action and ⋯; Who can see this full screen; no sideways scroll | manual | ☐ |

Also check:

- After the migration, existing reports on the same scope form one series; reports on other scopes are separate.
- ⋯ → **Move to series**: lists only series on the same scope, plus "A new series of its own"; moving changes nothing
  in the report. A report made with **New report from this** joins its source's series.
- ⋯ → **Rename** on a final report works; **Delete report in progress** shows only on a report in progress and says
  the series is not affected; **Archive** always asks and says the report stays in its series.
- Changing the scope of a report in progress with a comparison set asks "This drops the comparison with {name}.
  Change anyway?"; Cancel leaves everything as it was.
- Existing final reports still verify; their PDF, deck and Excel download as before (only the file name may now keep
  Khmer letters).
- Columns menu on All reports adds Code, Report on, Compared with and Finalised on, and is remembered in this browser.
- Filters on All reports: status, scope, Shared (By link, With my coach, Not shared), search, Show archived.
- Axe on `/vision-map/reports` (with the trend open), `/vision-map/reports/{id}` on each tab (Summary, Commentary,
  Details, Export, Sharing) and the finalise check, in light and dark: no violations. The save state is announced.
