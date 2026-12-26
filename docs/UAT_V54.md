# UAT checklist – Plan checklist (V54)

For the acceptance criteria in BRD 54.0.0 (AC-54-01 to AC-54-16). One migration, `V123__plan_checklist_nothing_needed.sql`,
adds `plan_nothing_needed` (dream, row, note, date). `GET /plan-status/{dreamId}` gains groups, states, numbers, missing
items and reached goals; new: `GET /plan-status`, `PUT` and `DELETE /plan-status/{dreamId}/nothing-needed`,
`POST /milestones/{id}/restore`. Q-54-3 answered **yes**: "Nothing needed for now" on Resources needed counts towards
complete plans (FR-75). What makes the core rows done, `planReady` and inner blocker privacy are unchanged (BR-54-02).

Account **Planner** with the data in `docs/UX_TEST_PLAN_CHECKLIST.md` §2. Check in English and Khmer, light and dark, in
every interface style, on a laptop (1280 px) and a phone (360 px).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-54-01 | Dream with statement and goals, one goal without steps → open the checklist | "Core plan 2 of 4"; Steps is To do with **Do this next**; Make it stronger has its own count | `PlanPage.test.tsx` (summary), `ModulesAndPlanFlowTests` (V54 rows) | ☐ |
| AC-54-02 | Expand Steps | The goal is named; its name opens the drawer; **Fix in Build my plan** opens Steps on that goal | `PlanPage.test.tsx` (missing), `PlanBuilderPage.test.tsx` (goal link) | ☐ |
| AC-54-03 | Three steps without dates → expand Dates | All three named, each opening its drawer | `PlanPage.test.tsx` (missing) | ☐ |
| AC-54-04 | Done Goals → **See them** | The vision map opens on this dream folded to goals | `PlanPage.test.tsx` (See them), `VisionMapTree.v47.test.tsx` (fold) | ☐ |
| AC-54-05 | Three dreams, one ready → open the switcher | Each shows "Core {n} of 4" or "Core plan ready" | `PlanPage.test.tsx` (switcher) | ☐ |
| AC-54-06 | Open `/plan` with no `?dreamId` | Opens the most recently changed dream whose core is not complete | `PlanPage.test.tsx` (switcher, text) | ☐ |
| AC-54-07 | Switch dream | Skeleton rows, then the new rows; no blank card | `PlanPage.test.tsx` (skeleton) | ☐ |
| AC-54-08 | No partner → People → **Nothing needed for now** | "Nothing needed for now · {date}" and **Change** | `PlanPage.test.tsx`, `ModulesAndPlanFlowTests` (nothing needed) | ☐ |
| AC-54-09 | Then link a partner to the dream | Row done by the partner; the choice is cleared | `ModulesAndPlanFlowTests` (nothing needed) | ☐ |
| AC-54-10 | Khmer, 3 steps without a date | The Dates detail is all Khmer with the number | `PlanPage.test.tsx` (text) – Khmer manual | ☐ |
| AC-54-11 | Khmer → milestones | Dates in Khmer | manual | ☐ |
| AC-54-12 | The last core row becomes done → return | "Your core plan is ready." with **Go to Today** and **See the timeline**; celebrated once, then a calm line | `PlanPage.test.tsx` (ready) | ☐ |
| AC-54-13 | A goal of this dream completed → Milestones | "Goal reached: {goal}" with **Add as a milestone** (prefills) and **Not now** | `PlanPage.test.tsx` (milestones), `ModulesAndPlanFlowTests` (reachedGoals) | ☐ |
| AC-54-14 | Milestone → **⋯ → Remove** | Removed, with **Undo** that brings it back | `PlanPage.test.tsx`, `ModulesAndPlanFlowTests` (restore) | ☐ |
| AC-54-15 | Dream "ផែនការ ២០២៧" → Download PDF | File name keeps the Khmer title and the date | `PlanPage.test.tsx` (PDF name) | ☐ |
| AC-54-16 | 360 px | No sideways scroll; each action full width under its row | manual | ☐ |

Also check:

- Only one assistant button; it follows the expanded or focused row, and Milestones.
- A failed load shows the error in the card with **Try again**; a failed milestone action shows under the form; a failed
  PDF shows under the header line.
- Another user's dream: `PUT`/`DELETE .../nothing-needed` and `POST /milestones/{id}/restore` answer 404
  (`AccessControlSweepTests`).
- Deleting the account removes the choices (`AccountService`); deleting a dream permanently removes them (cascade).
- Progress (BO-02 Complete plans) counts a ready plan whose Resources needed is "Nothing needed for now".
- Axe on `/plan` with a row expanded, the Nothing needed dialog open and the milestone menu open, in light and dark.
- Khmer: every string in `docs/km-review-v54.csv` reviewed, including plurals.
