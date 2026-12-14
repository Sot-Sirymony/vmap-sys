# UAT checklist – Build my plan, step 2: Inner blockers (V57)

For the acceptance criteria in BRD 57.0.0 (AC-57-01 to AC-57-14). No migration and no new endpoint. The draft's JSON
gains `innerLookedOn`; the INNER stage is kept as INNER again (D-57-1, amending BRD 53 FR-53-01 and FR-53-07). The
Assessment page reads `?from=build&dreamId={id}`. Proposed answers used: Q-57-2 (yes, seven steps), Q-57-3 (the check
in the step is the same record as the Assessment page), Q-57-5 (a blocker from a chain is for this dream), Q-57-6 (a
new low chain opens the full step instead of the fast path). Q-57-4 (kind titles) waits for the design and Khmer
reviewers.

Account **Planner** with the data in `docs/UX_TEST_PLAN_STEP2.md` §2. Check in English and Khmer, light and dark, in
every interface style, on a laptop (1280 px) and a phone (360 px).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-57-01 | No check yet → Build my plan → Next | Step 2 "What might hold you back inside?" shows the six statements with 1 to 5 each; no page change | `PlanBuilderV57.test.tsx`, `PlanBuilderPage.test.tsx` | ☐ |
| AC-57-02 | Rate all six → **See my result** | The result shows in the step; the Assessment page shows the same check | `PlanBuilderV57.test.tsx` (same `saveChainAssessment`) | ☐ |
| AC-57-03 | Rate "I try things even when they might not work" 2 | "Holding back in case it fails", "You rated '…' 2 of 5." and a practice naming the dream | `PlanBuilderV57.test.tsx` | ☐ |
| AC-57-04 | All scores 4 or 5 | "Nothing stands out right now. Good." with **Continue** | `PlanBuilderV57.test.tsx` | ☐ |
| AC-57-05 | A named chain → **This is me** | A blocker for this dream with the kind title and practice; Saved, **Edit**, **Undo** | `PlanBuilderV57.test.tsx`, `InnerBlockers.test.tsx` | ☐ |
| AC-57-06 | That blocker → **Make it a daily habit** | A habit is created; "Added to Today's habits." with **Undo** | `PlanBuilderV57.test.tsx` | ☐ |
| AC-57-07 | Three habits already → **Make it a daily habit** | The habits limit message in place; nothing created | `PlanBuilderV57.test.tsx` (refusal in place), manual | ☐ |
| AC-57-08 | **Add my own** | Two fields (What holds you back?, One small practice); **More** shows the others; saved for this dream | `PlanBuilderV57.test.tsx` | ☐ |
| AC-57-09 | Open step 2 | The privacy line is under the title, before any question | `PlanBuilderV57.test.tsx` | ☐ |
| AC-57-10 | **Skip for now** | Goals opens; the step's mark says **Skipped**; Check and add shows R-05 once | `PlanBuilderV53.test.tsx` (marks), `PlanRuleServiceTest` (R-05) | ☐ |
| AC-57-11 | Check 20 days old and one blocker for this dream → open step 2 | "You looked at this on {date}. Nothing changed?" with the blocker's name, **Continue**, **Look again** | `PlanBuilderV57.test.tsx` | ☐ |
| AC-57-12 | **More about the six chains** → save a check on the Assessment page | **Back to your plan** returns to step 2 with the new result | `AssessmentPage.test.tsx`, manual | ☐ |
| AC-57-13 | An old draft at stage INNER, or `?stage=INNER` | Step 2 opens | `PlanStagesTest`, `PlanBuilderDraftFlowTests`, `PlanBuilderPage.test.tsx` | ☐ |
| AC-57-14 | 360 px, rate the six | Large choices (44 px); no sideways scroll; Continue and Skip stay visible | Manual | ☐ |

Also check: no AI button on step 2; no inner blocker text in AI requests, the plan PDF, reports or admin views
(D-34-11, D-34-12); a failed load or a failed save of the check shows **Try again** and keeps the ratings
(FR-57-15); every string in Khmer (`docs/km-review-v57.csv`).

Tester: ____________ Date: ____________
