# UAT checklist – Today (V52)

For the acceptance criteria in BRD 52.0.0 (AC-52-01 to AC-52-18). One migration, `V121__today_ux.sql`, adds
`vision_steps.completed_at` (not backfilled) and makes `attitude_checkins.score` optional. `GET /daily-plan` gains
`late`, `dueToday`, `doneToday`, `nextDue`, `dailyReviewId`, item `progressPercent`, habit `lastSevenDays` and an
optional `tz` parameter. No new endpoint. Account **Planner** with the data in `docs/UX_TEST_TODAY.md` §2. Check in
English and Khmer, light and dark, in every interface style, on a laptop (1280 px) and a phone (360 px).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-52-01 | 4 due today, 2 late, 1 done, a coach comment, weekly review due → open Today on a phone | "4 to do · 2 late · 1 done" first; two notice lines; the Late group starts on the first screen | `TodayPage.test.tsx` (summary, notices), `TodayUxFlowTests` | ☐ |
| AC-52-02 | 5 notices | Three lines with "2 more" | `TodayPage.test.tsx` (notices) – shows 4 notices / "1 more" | ☐ |
| AC-52-03 | Weekly review notice → **Hide for today** | Gone until tomorrow on this device | `TodayPage.test.tsx` (notices) | ☐ |
| AC-52-04 | Tick a task due today | Tick shows at once; moves to Done today; "Done: {title}" with Undo; summary updates; no page reload | `TodayPage.test.tsx` (ticks at once) | ☐ |
| AC-52-05 | That snackbar → **Undo** | Back in Due today with its earlier status and progress | `TodayPage.test.tsx` (ticks at once) | ☐ |
| AC-52-06 | Network off → tick a task | Row returns unticked with the message and **Try again** under it | `TodayPage.test.tsx` (refused tick) | ☐ |
| AC-52-07 | Double-tap a tick box | One request | `TodayPage.test.tsx` (ticks at once) | ☐ |
| AC-52-08 | Khmer, a task late since 1 Dec | "យឺតតាំងពី 1 ធ្នូ" | manual (Khmer) | ☐ |
| AC-52-09 | ⋯ → **Move to next week** | Due date is next Monday; leaves Today; "Moved to {date}. Undo" | `TodayPage.test.tsx` (moves a late step) | ☐ |
| AC-52-10 | ⋯ → **I'm blocked** → Partner, a reason | Saved as Blocked with the reason; Get help opens with Partner chosen | `TodayPage.test.tsx` (blocked) | ☐ |
| AC-52-11 | I'm blocked without a reason | Save stays disabled; nothing saved | `TodayPage.test.tsx` (blocked) | ☐ |
| AC-52-12 | 3 done, 1 blocked, 2 late → **Close the day** | Five questions prefilled with those items; all editable | `TodayPage.test.tsx` (close the day) | ☐ |
| AC-52-13 | Save | A Daily review dated today on Reviews; "Day closed." with Edit; Tomorrow opens | `TodayPage.test.tsx` (close the day), `TodayUxFlowTests` (dailyReviewId) | ☐ |
| AC-52-14 | Today open from 23:50, return at 00:10 | "It is a new day." and the new date's items | `TodayPage.test.tsx` (new day) | ☐ |
| AC-52-15 | Habit ⋯ → Archive → confirm | Archived with Undo; history kept | `TodayPage.test.tsx` (habit) | ☐ |
| AC-52-16 | Nothing due | "Nothing is due today." with the next due item and **Start it early** | `TodayPage.test.tsx` (empty day), `TodayUxFlowTests` (nextDue) | ☐ |
| AC-52-17 | AI on → **Help me choose** → a suggestion | That item's drawer opens | `TodayPage.test.tsx` (help me choose) | ☐ |
| AC-52-18 | 360 px, scroll Today | Summary stays at the top; no sideways scroll; row ⋯ is a bottom sheet | `flows.e2e.ts` (NFR-01, no sideways scroll) – sticky and sheet manual | ☐ |

Also check:

- A step completed today (tick, or its last task finished) shows under Done today; a step reopened leaves it
  (`TodayUxFlowTests`). Steps completed before V52 do not show (R-05).
- Done today uses the browser's time zone: complete something at 23:30 and at 00:30 local time.
- A check-in note typed with no score saves and shows **Saved**; Journal and the coach's view show "No score".
- Also today: a follow-up due in three days and a Streamline reminder each have Done; Done on an item that is also in
  Your day moves that row too.
- Owner shows on a row only when it is not you. Late wording never says "Failed"; six late items show the
  **Move dates** line.
- Close the day: the header link shows after 17:00 only; Edit loads the saved answers.
- Axe on `/today` with a notice, the row menu open, Close the day open and the Tomorrow panel open, in light and dark.
