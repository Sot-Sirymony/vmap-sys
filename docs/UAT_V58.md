# UAT checklist – Build my plan, step 3: goals that add up to the dream (V58)

For the acceptance criteria in BRD 58.0.0 (AC-58-01 to AC-58-14). **No migration**: Q-58-3's goal order uses the
existing `goals.sort_order` (set by the vision map's drag and drop) instead of a new `sequence_number`; add-plan now
writes it. The draft's JSON gains goal `reason`, `goalsCover` and `coverageNote`. Proposed answers used: Q-58-2 (rename
to "How you'll know it's done" in the interface; the Excel column is unchanged), Q-58-3 (yes, Should), Q-58-4 (no
coverage check without a success line; a link to add it), Q-58-5 (no AI judgement of coverage), Q-58-6 (a cancelled
request still counts, and the line says so). Rule levels (R-02, R-04, R-07, MAX_NEW_GOALS) are unchanged.

Account **Planner** with the data in `docs/UX_TEST_PLAN_STEP3.md` §2. Check in English and Khmer, light and dark, in
every interface style, on a laptop (1280 px) and a phone (360 px).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-58-01 | Dream success "Run a 10 km race" by 1 Jun 2027 → step 3 | Strip: title, "Done when: Run a 10 km race", "By 1 Jun 2027"; stays visible on scroll | `PlanBuilderV58.test.tsx`, manual (sticky) | ☐ |
| AC-58-02 | Measure "be fitter" | "Could be clearer" with the hint and example | `PlanBuilderV58.test.tsx` | ☐ |
| AC-58-03 | Goal date 1 Sep 2027 | "This is after your dream's date." with Use 1 Jun 2027 and Move the dream; Use sets the date | `PlanBuilderV58.test.tsx` | ☐ |
| AC-58-04 | Six new goals | "6 goals" and the more-than-five line | `PlanBuilderV58.test.tsx` | ☐ |
| AC-58-05 | Suggest goals | Placeholders, "Usually under 30 seconds", Cancel; a late answer is ignored | `PlanBuilderV58.test.tsx` | ☐ |
| AC-58-06 | Suggestions arrive | "Why this goal: …"; description under More | `PlanBuilderV58.test.tsx` | ☐ |
| AC-58-07 | A stretch suggestion | Stretch chip; the button's line explains stretch | `PlanBuilderV58.test.tsx` | ☐ |
| AC-58-08 | Four suggestions, one Kept, one edited → Change suggestions → Smaller goals | "Changes 2 suggestions you have not edited or kept"; only those change | `PlanBuilderPhase3.test.tsx`, `PlanBuilderV58.test.tsx` | ☐ |
| AC-58-09 | Three goals → Not yet → "nothing about training plan" | Add a goal and Suggest a goal for this; the note is kept and sent | `PlanBuilderV58.test.tsx`, `PlanBuilderDraftFlowTests` | ☐ |
| AC-58-10 | Move goal 3 to first → add the plan → vision map | Goals in that order | `PlanBuilderDraftFlowTests` (sort order), manual | ☐ |
| AC-58-11 | Remove a goal with 4 new steps | "Removed '…' and its 4 new steps." Undo restores all, in place | `PlanBuilderV58.test.tsx` | ☐ |
| AC-58-12 | Two goals already in the plan → Already in your plan | Measure, date, status, step count, Add steps | `PlanBuilderV58.test.tsx` | ☐ |
| AC-58-13 | AI off → Add a goal | Focus on Goal with its hint; no refine or stretch | `PlanBuilderV58.test.tsx` | ☐ |
| AC-58-14 | 360 px | One column; dream strip one line (Show the dream); no sideways scroll | Manual | ☐ |

Also check: "How you'll know it's done" on the Goals page form, the record drawer and the plan assistant; the rating
asks once, folded, after acting on a request's suggestions; Check and add still lists R-02 and R-04 as before.

Tester: ____________ Date: ____________
