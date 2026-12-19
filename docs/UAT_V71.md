# UAT checklist – Daily flow, Catch up, stuck actions and safer forms (V71)

For the acceptance criteria in [BRD 71.0.0](BRD%20Sprint%202/BRD_VisionMappingManagementSystem_v71.0.0.md) (Section 8).
All requirements FR-71-01 to FR-71-23 are built, frontend and backend, on the proposed answers to Q-71-01 to Q-71-05:

- **Q-71-01:** new accounts have Start on Today on.
- **Q-71-02:** Catch up shows at 5 late items, or after 3 days without plan activity with at least 1 late item.
- **Q-71-03:** Not now hides Catch up until tomorrow, on this device only.
- **Q-71-04:** Put my first task on Today is the main button on Plan added.
- **Q-71-05:** the gratitude note in Close the day is for everyone.

There is no new endpoint and no migration. `GET /api/daily-plan` adds `daysSinceActivity`, and the Today preferences
accept the `DAILY_LOG` block. No V71 screen calls AI (BR-71-04).

Use a fresh account and a copy of a real account. Check in English and Khmer, light and dark, in every interface style,
on a laptop (1280 px) and a phone (360 px).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-71-01 | Wisdom features shown → Today → Daily Log card → **Mark as read**, then **Capture a verse** (reference, own words) → Save verse → open the Daily Log page | The card shows "1. Read: Proverbs {chapter for the date}". Each save shows Saving… then Saved. The Daily Log page shows the chapter read and the verse of the day, with no duplicate records | `DailyLogTodayCard.v71.test.tsx` | ☐ |
| AC-71-02 | Settings → hide wisdom features → Today → Close the day | No Daily Log card; Close the day has two parts (Your day, Gratitude) | `DailyLogTodayCard.v71.test.tsx`, `CloseDayDialog.v71.test.tsx` | ☐ |
| AC-71-03 | Close the day → answer the review, choose Partly and a lesson, write a gratitude note → Save. Then repeat with the network cut before Save, and Try again | One Daily review (Reviews), the reflection (Daily Log), one gratitude entry (Gratitude). With a failure: the saved parts say Saved; the failed part says Not saved with Try again and keeps the text; "Close without the rest" closes | `CloseDayDialog.v71.test.tsx` | ☐ |
| AC-71-04 | Build my plan → Plan added → **Put my first task on Today**. Repeat with three items already in Focus | Today opens with the first open task (earliest due date, then plan order) in Focus, outlined and scrolled into view. With a full Focus: "Your top 3 is full", Replace "…" or Keep my three | `PutFirstTaskButton.test.tsx`, `todayModel.v71.test.ts` | ☐ |
| AC-71-05 | Six late items → Today → **Catch up** → Done, Do today, Move (Tomorrow), Archive (confirm), Skip, Done → summary → Back to Today. Tap Undo on the Done toast | One item at a time, oldest first ("1 of 6"). Nothing changes without a tap; Skip changes nothing. The summary counts each outcome. Today updates without a reload; Undo brings the item back | `CatchUpDialog.test.tsx`, `TodayPage.test.tsx` | ☐ |
| AC-71-06 | Two late items and plan activity yesterday → Today. Then six late items → **Not now** | No Catch up notice. After Not now, the notice is gone until tomorrow on this device; "Lots of late items? Move dates" comes back | `TodayPage.test.tsx`, `todayModel.v71.test.ts`, `TodayInMotionFlowTests` | ☐ |
| AC-71-07 | Block a task → Today, Tasks board, Vision Map tree, record details drawer → **Get help** from the Vision Map | Each place shows Get help, then Break into smaller tasks (tasks only), with the same words. Get help opens with the task chosen; the obstacle is saved on that task | `TodayRow.v71.test.tsx`, `terms.test.ts`, `GetHelpDialog` tests | ☐ |
| AC-71-08 | Type in a new dream (or an obstacle, a message, the Daily Log reflection, Close the day) → reload the tab → **Restore what you typed**. Then type again and sign out, and sign back in | The text comes back. Discard removes it. After sign-out no draft is offered | `useSessionDraft.test.tsx`, `CloseDayDialog.v71.test.tsx` | ☐ |
| AC-71-09 | 360 px wide → Today, Catch up, Close the day, a blocked task's details drawer | No sideways scroll; Catch up and Close the day fill the screen with the buttons in a bar at the bottom; the drawer shows Get help (or Mark complete) and Close at the bottom; every button is at least 44 × 44 px | Manual | ☐ |
| AC-71-10 | Add `tr('Something new')` to a V71 component without a `km.ts` entry → run the frontend tests | `khmerV71.test.ts` fails and names the string | `khmerV71.test.ts` | ☐ |
| AC-71-11 | Run AC-71-01 to AC-71-09 → Admin → AI usage | No AI request in that time | Manual | ☐ |
| AC-71-12 | CI on the V71 commit | Backend `mvn verify` (coverage ≥ 94% lines, ≥ 75% branches), frontend tests, lint, build, Sonar gate all pass | CI | ☐ |

## Other checks

| Requirement | Steps | Expected | Result |
| --- | --- | --- | --- |
| FR-71-03 | Customise Today → turn Daily Log off | The card is hidden; on again, it shows; the choice is kept on every device | ☐ |
| FR-71-13 | Catch up offered → Today | Catch up is the only primary button; Plan my day is secondary | ☐ |
| Q-71-01 | Register a new account | Today opens after sign-in (Start on Today is on) | ☐ |
| FR-71-23 | Keyboard only: open Catch up and Close the day, Tab through, press Escape. Turn on reduce motion | Focus stays in the sheet, returns to the button on close; Saved does not fade; the highlighted row does not scroll smoothly | ☐ |
| NFR-71-03 | Developer tools → Application → Storage while typing a dream | Draft only under Session Storage (`vms-draft:{user}:…`), never Local Storage; no request sends it | ☐ |
