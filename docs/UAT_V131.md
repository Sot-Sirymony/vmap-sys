# UAT checklist: Today as a dashboard (V131)

For the acceptance criteria of [BRD 131](BRD%20Sprint%202/BRD_VMS_v131.md). Use an account with a stuck, a waiting, a late and a due-today task and at least one habit. Tick each line and note anything that differs.

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-131-01 | At 1,280 px open Today | Work on the left, practice on the right, head above, Close the day across the bottom | `todayV131.e2e.ts` | ☐ |
| AC-131-02 | Open Today on a phone | One column, no sideways scroll, Focus near the top | `todayV131.e2e.ts`, `phonePagesV86.e2e.ts` | ☐ |
| AC-131-03 | Read the head | Five indicators, a zero shown as 0 | `TodayHero.test.tsx` | ☐ |
| AC-131-04 | Press **late**, then **Show all groups** | Only late items, then everything | `TodayPage.v131.test.tsx` | ☐ |
| AC-131-05 | Look at a late, a critical and a started task | Red late chip with words, flag with the priority word, blue In progress | Visual check | ☐ |
| AC-131-06 | Use every action on a row (tick, ⋮, Get help, Unblock, Follow up) | Works as before | `TodayPage.test.tsx`, `TodayPage.v55.test.tsx` | ☐ |
| AC-131-07 | Read the Daily Log, check-in, habits and week in the right column | All four work as before | Component tests | ☐ |
| AC-131-08 | Turn Habits off in Customise Today | No empty space | `TodayPage.v131.test.tsx` | ☐ |
| AC-131-09 | Choose Khmer, dark mode, then High contrast | Everything can be read | Screenshots; Khmer needs a reader | ☐ |

Still to check by a person: a screen reader, a real iPhone and Android phone, and the Khmer draft in `km-review-v131.csv`.
