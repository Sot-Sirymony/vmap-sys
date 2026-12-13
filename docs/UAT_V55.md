# UAT checklist – Today, part two (V55)

For the acceptance criteria in BRD 55.0.0 (AC-55-01 to AC-55-19). One migration, `V123__today_focus_and_preferences.sql`,
adds `daily_focus` and, on `app_users`, `today_hidden_blocks` and `start_on_today`. `GET /daily-plan` gains `groups`,
`load`, `week`, `focusPlanned`, `yesterdayFocus` and per-item `details`; new: `PUT /daily-plan/{date}/focus` and
`GET`/`PUT /today-preferences`. Proposed answers used: Q-55-2 Focus optional, Q-55-3 hours ÷ 5, Q-55-4 week from
Monday, Q-55-5 Stuck and Waiting 7 days ahead, Q-55-6 Start on Today off by default.

Account **Planner** with the data in `docs/UX_TEST_TODAY_2.md` §2. Check in English and Khmer, light and dark, in every
interface style, on a laptop (1280 px) and a phone (360 px).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-55-01 | A task In Progress due Friday → open Today on Monday | Under **In progress** (folded, "1 in progress") with its start date and % | `TodayPage.v55.test.tsx` (groups), `TodayInMotionFlowTests` | ☐ |
| AC-55-02 | A step Waiting, due tomorrow, with a follow-up Wednesday | Under **Waiting on others** with its next action and "Follow up Wed"; summary "· 1 waiting"; not in the to-do count | `TodayPage.v55.test.tsx` (groups), `TodayInMotionFlowTests` | ☐ |
| AC-55-03 | A task Blocked and late, its obstacle with 2 helpers, 1 asked | Under **Stuck** with "Late since", the reason, "2 helpers · 1 asked", **Get help** and **Unblock** | `TodayPage.v55.test.tsx` (groups, Get help) | ☐ |
| AC-55-04 | A task due in 3 days, not started → Coming up → **Start early** | Moves to In progress with Undo | `TodayPage.v55.test.tsx` (Start early) | ☐ |
| AC-55-05 | A task in Focus and late | Shows once, in Focus, with its Late mark | `TodayInMotionFlowTests`, `todayModel.v55.test.ts` | ☐ |
| AC-55-06 | First visit today | "Plan your day · 1 minute" with **Plan my day** and **Not today** | `TodayPage.v55.test.tsx` (invite) | ☐ |
| AC-55-07 | Yesterday's Focus had one unfinished item → Plan my day | That item is ticked first and can be unticked | `TodayPage.v55.test.tsx` (plan), `TodayInMotionFlowTests` | ☐ |
| AC-55-08 | Pick three → **Start my day** | Focus shows them in my order, "0 of 3 done"; priority and dates unchanged | `TodayPage.v55.test.tsx` (plan), `TodayInMotionFlowTests` | ☐ |
| AC-55-09 | Try to pick a fourth | Cannot be ticked; a line says up to three | `TodayPage.v55.test.tsx` (plan) | ☐ |
| AC-55-10 | All Focus items done | "Focus done. Anything else is a bonus." | `TodayPage.v55.test.tsx` (focus) | ☐ |
| AC-55-11 | Hours a week 15, 7 h of estimated work today | "About 7 h planned today · you have about 3 h a day", **More than you have today.** with **Move some** | `TodayPage.v55.test.tsx` (load) | ☐ |
| AC-55-12 | Move some → move two low-priority items to tomorrow | The load updates; each move has Undo; Focus items are not offered | `TodayPage.v55.test.tsx` (load) | ☐ |
| AC-55-13 | No hours a week set | "Set your hours a week to see if the day fits" with **Set hours a week** | `TodayPage.v55.test.tsx` (hours) | ☐ |
| AC-55-14 | **Add to today**: title, a recent step, **Add to my focus** | A task due today, owner me, Medium, under that step, shown in Focus | `TodayPage.v55.test.tsx` (add) | ☐ |
| AC-55-15 | No step chosen → Add | The form asks for a step; nothing is created | `TodayPage.v55.test.tsx` (add) | ☐ |
| AC-55-16 | Hide Habits, turn on Start on Today → sign in on another device | Today opens first; Habits is hidden | `TodayPage.v55.test.tsx` (customise), `StartOnToday.test.tsx`, `TodayInMotionFlowTests` | ☐ |
| AC-55-17 | A Focus item whose dream has a why | "For {dream}: {why}" on one line, up to 120 characters | `TodayPage.v55.test.tsx` (focus), `todayModel.v55.test.ts` | ☐ |
| AC-55-18 | Four items done Monday, Daily review saved Tuesday → This week | Monday shows 4; Tuesday has the closed mark; no red on empty days | `TodayPage.v55.test.tsx` (week), `TodayInMotionFlowTests` | ☐ |
| AC-55-19 | 360 px → Plan my day and Add to today | Full-screen sheet with sticky buttons; bottom sheet for Add; no sideways scroll | `TodayPage.v55.test.tsx` (phone) – manual for scroll | ☐ |

Also check:

- Another user's item in `PUT /daily-plan/{date}/focus` answers 404; four items answer 400 (`TodayInMotionFlowTests`,
  `AccessControlSweepTests`).
- Deleting the account removes the Focus rows (`AccountService`).
- Moving a Focus item to another day removes it from the Focus; Undo puts it back.
- A failed preferences load shows every block (fails soft); a failed Focus save shows the reason in Plan my day.
- Start on Today: the Dashboard link in the sidebar still opens the Dashboard after the first redirect.
- Coaches and admins see none of the Focus, load or week data (NFR-55-04); nothing new is sent to AI.
- Axe on `/today` with Plan my day, Add to today, Move some and Customise Today open, in light and dark.
