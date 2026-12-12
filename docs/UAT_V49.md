# UAT checklist – Vision Map Timeline (V49)

For the acceptance criteria in BRD 49.0.0 (AC-49-01 to AC-49-14). No migration and no backend change. Account
**Participant** with the test data in `docs/UX_TEST_TIMELINE.md` §2, plus a step with 4 tasks and 3 late tasks. A
second account with a shared plan link (view-only). Check in English and Khmer, light and dark, in every interface
style, on a laptop (1280 px) and a phone (360 px). Run the usability test in `docs/UX_TEST_TIMELINE.md` before and
after.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-49-01 | Vision Map tab (the dream list) | View choices are only **Cards** and **Table**; the Timeline tab shows every dream on a calendar. A browser that had chosen the old Timeline view sees Cards with a note and **Open the Timeline** once | `DreamDetailPage.test.tsx` (FR-49-01, R-02) | ☐ |
| AC-49-02 | A dream → **Timeline** → **See with other dreams** | The Timeline tab opens with this dream open and scrolled into view (`?focus=`) | `DreamDetailPage.test.tsx` (TL-FR-03, FR-49-01) | ☐ |
| AC-49-03 | Hover, then Tab to, the bar of a step whose end is worked out and that runs past its goal | The tooltip and the screen reader say "End date worked out from its last task" and "Runs 6 day(s) past its goal" (a step's end is worked out from its last task, never from its goal) | `VisionMapTimeline.v49.test.tsx` (FR-49-05), `timelineRules.test.ts` | ☐ |
| AC-49-04 | Look at a late task and the today line | The bar has a red end and its row says **Late**; the today line is the accent colour, labelled **Today**, not red | `VisionMapTimeline.v49.test.tsx` (FR-49-06) | ☐ |
| AC-49-05 | 3 late tasks and 1 step ending after its goal → **Date problems (4)** | 4 rows in Late (3) and Ends after what it belongs to (1), each saying what and by how much | `VisionMapTimeline.v49.test.tsx` (FR-49-08), `timelineRules.test.ts` | ☐ |
| AC-49-06 | The step row → **Move to {goal end}** | The step's date changes, is checked like a form save (a refusal shows the reason), and **Undo** is offered for 10 seconds | `VisionMapTimeline.v49.test.tsx`, `useTimelineReschedule.test.tsx` | ☐ |
| AC-49-07 | 5 undated steps → open the Timeline → **Show** → date two of them | The banner says 5 items have no date; the two saved steps appear on the chart at once | `VisionMapTimeline.v49.test.tsx` (FR-49-07) | ☐ |
| AC-49-08 | Press **Move dates** | A bar says how to move dates, with **Done**; bars become draggable; it stays on for the session | `VisionMapTimeline.v49.test.tsx` (FR-49-09) | ☐ |
| AC-49-09 | Drag a task one week later | "Moved {title} to Fri, Dec 20." in my language, with Undo | `useTimelineReschedule.test.tsx` (FR-49-11) | ☐ |
| AC-49-10 | Drag a step with 4 tasks 5 days later | Asked "Move {title} and its 4 task(s) 5 day(s) later?"; **Move all** moves all five; one Undo restores them; if one cannot move, nothing moves and the reason names it | `VisionMapTimeline.v49.test.tsx`, `useTimelineReschedule.test.tsx` (FR-49-10, R-01) | ☐ |
| AC-49-11 | In a dream: Quarter zoom, **Needs attention** and **Table**; leave and come back | The same zoom, filter and view | `VisionMapTimeline.v49.test.tsx` (FR-49-13) | ☐ |
| AC-49-12 | **Zoom → Fit plan** | The whole dream's span fits the width | `VisionMapTimeline.v49.test.tsx` (FR-49-03), `timelineRules.test.ts` | ☐ |
| AC-49-13 | 360 px: open a dream's Timeline | Late, This week, Next week, Later and Undated; each row says "Due Fri, Dec 20 · 2 day(s) late"; tapping a task opens the drawer where its due date can be changed | `VisionMapTimeline.test.tsx` (FR-49-14) – drawer manual | ☐ |
| AC-49-14 | Open a shared plan link (view-only) | Tooltips, filters and Date problems show, without fix buttons; no Move dates; no date fields | `VisionMapTimeline.v49.test.tsx` (AC-49-14) | ☐ |

Also check:

- The toolbar is one row at 1280 px: ‹ Today ›, Zoom, Calendar / Table, the three quick filters, Date problems,
  Move dates, Fold, ⋯ View options. View options holds the marks, the busy band, the legend, Keys and Print. New
  dream is the Timeline tab's page action only.
- **This month** is the first zoom of a dream's Timeline; **Month** stays the Timeline tab's (Q-49-6).
- On the Timeline tab, a goal, step or task opens in the record drawer; a dream opens on its map. The address keeps
  zoom, quick filters (`quick=`, `done=hide`), Table (`as=table`) and open rows (`rows=`); old `open=all` links still
  open every row.
- Keys: **T** today, **+** / **-** zoom, **M** Move dates, **F** the quick filters; never while typing in a field.
- Date problems with more than 20 rows in a group shows **Show more**.
- Printing still prints the chart and the legend; the panels do not print.
- Axe on `/dreams/{id}?view=timeline` and `/vision-map/timeline` in light and dark: no violations; tooltips can be
  dismissed with Esc and hovered.

Khmer: review the drafts in `docs/km-review-v49.csv`.
