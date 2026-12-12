# UAT checklist – Streamline (V27, V30, V32, V45)

One script for the whole Streamline feature (BRD 45, BR-45-07 and FR-45-11). It replaces `UAT_V27.md` and
`UAT_V32.md` for sign-off, and adds the V30 criteria, which never had a script. Those two files are kept for history.

Sources of the criteria:

| Prefix | BRD | What |
| --- | --- | --- |
| SRC | [27.0.3](VMS_BRD_V27.0.0.md) | The five-stage review, cycle time, repeating tasks |
| SAC | [30](VMS_BRD_V30.0.0.md) | Streamline AI: picks, auto-load, batch apply, drafts, advice, Ask |
| SFC | [32.0.0](VMS_BRD_V32.0.0.md) | Saved suggestions, batch Undo, Draft all, reminders, nudge, dismissals |
| AC-45 | [45.0.0](VMS_BRD_V45.0.0.md) | Origin, 90-day results, report, named owner, 1-in-10 hint, no repeat rule outside a review |

## Set-up

Staging server with migrations up to **V117**. Accounts:

- **Busy**: a goal with at least 8 open steps and several tasks per step (some with estimates), one task Blocked, one
  Waiting, at least 3 tasks moved to In progress and then Completed. AI consent on, email reminders on, no weekly
  review in the last 7 days.
- **Slow**: a step with at least 3 tasks completed 4 to 6 months ago and 3 this month, the recent ones taking at least
  twice as long. (Ask a developer to set the dates.)
- **Coach**: the coach of an active cohort that includes Busy.
- **Admin**: an administrator. AI on, monthly budget at least US$5. Admin holds **View Streamline report**.
- **Five more users** (for AC-45-04 and AC-45-05): each starts one review from the Goals menu.

Some cases need a developer to move dates (a review completed 90 days ago) or to run the daily results job
(`StreamlineResultJob`, 03:17 server time). Note it in Result when you do.

Tick each line and note anything that differs. Check every page in Modern, Classic, Liquid Glass and Tracker, light
and dark, English and Khmer, and at 360px (case A11Y).

## 1. The review (V27)

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| SRC-01 | Busy: Goals → a goal's menu → **Streamline**. Try to open stage 4. Choose **Not needed…** with "no" as the reason | Stages 2–5 are locked; the short reason is refused. Answer stage 1 and **Done, next stage** opens stage 2 | `StreamlineReviewFlowTests`, `StreamlineReviewPage.test.tsx`, `e2e/streamline.e2e.ts` | ☐ |
| SRC-02 | Stage 1: **Select all**, set "Myself", name "Me", verdict "Needed", **Apply to selected**; then set one item to "Not sure" with no name | All items answered at once; the "Not sure" item needs no name and is listed first in stage 2 | same | ☐ |
| SRC-03 | Stage 2: **Delete** a step, then **Undo**. Delete a task and **Restore** it from "Cut in this review" | The step and its tasks are archived together and come back together; the summary counts "brought back"; nothing is permanently deleted | same | ☐ |
| SRC-04 | Stage 2: **Merge into** one step from another | The source step's open tasks move to the target; the source is archived | `StreamlineReviewFlowTests` | ☐ |
| SRC-05 | Finish all stages | The summary shows steps, tasks and hours before → after, and cut / brought back as counts (no percentages). The add-back hint follows AC-45-08 and AC-45-09 (changed in V45) | `StreamlineReviewFlowTests`, `StreamlineReviewPage.test.tsx` | ☐ |
| SRC-06 | Stage 4 on Busy's goal; open a completed task in the Excel export | Median days from start to done, and waiting / blocked time, appear; tasks finished before V27 have no figure | `StreamlineReviewFlowTests`, `CycleTimeCalculatorTest` | ☐ |
| SRC-07 | Stage 5: **Make it repeat** weekly on a task due yesterday; let the hourly job run; then archive the step | Exactly one new task appears, due in the future; after archiving the step, no more are made | `StreamlineReviewFlowTests` | ☐ |
| SRC-08 | Coach: Busy's participant page → Streamline reviews. Admin: open Busy's review URL | The coach sees the review read-only; the admin gets "not found" | `StreamlineReviewFlowTests`, `AccessControlSweepTests` | ☐ |
| CHIP | After a goal's review, open Goals; after a step's review, open Steps. Click the chip | "Streamlined {date}: −N steps" (or tasks) shows and opens the review | `streamlineParts.test.tsx` | ☐ |
| MAP | Vision Map: open a goal's and a step's menu | Both offer **Streamline** | `VisionMapTree.test.tsx` | ☐ |
| REPEAT | Streamline page → Repeating tasks: change how often, **Stop repeating**, then **Restart** | The change is saved; a stopped rule makes no new tasks; tasks already made stay | `streamlineParts.test.tsx`, `StreamlineReviewFlowTests` | ☐ |
| DASH | Dashboard → Insights | The Streamline card shows open reviews, items cut and brought back this quarter, the median cycle time with View as table, and at most one suggestion | – | ☐ |

## 2. Streamline AI (V30)

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| SAC-01 | Busy: Streamline page → **Ask AI which to streamline** | Up to 5 of Busy's own goals or steps, with reasons; a goal with an open review, or another user's goal, never appears | `StreamlineAiServiceTest`, `StreamlineAiPicks.test.tsx` | ☐ |
| SAC-02 | Open stage 2 of an open review. Leave and reopen it in the same session; then **Suggest again** | Suggestions load without a button; reopening does not ask again; Suggest again does | `streamlineStages.test.tsx` | ☐ |
| SAC-03 | Tick three cards → **Apply selected**; then **Apply all** on another stage. Ask a developer to make one fail | Applied in order; Apply all applies every applicable card; a failure stops the run and says how many were applied | `streamlineStages.test.tsx`, `StreamlineBatchFlowTests` | ☐ |
| SAC-04 | Stage 1 **Draft answer**: change source to Mentor and owner to "Research mentor" → **Apply** | Those values are saved, and the item is **not** Unnamed | `streamlineStages.test.tsx` | ☐ |
| SAC-05 | Stage 3 **Simplify** card: edit the new title → **Apply** | The step's title changes | `streamlineStages.test.tsx` | ☐ |
| SAC-06 | Open a completed review; then an open one | The completed review shows 2 to 4 advice points; the open one offers none | `StreamlineAiServiceTest` | ☐ |
| SAC-07 | Review page → **Ask**. Then Admin switches AI help off for this page | Questions about the review are answered; then it says AI help is off on this page | `StreamlineReviewPage.test.tsx` | ☐ |
| SAC-08 | Turn AI consent off | Every AI panel says why AI is missing; the review works fully | `streamlineStages.test.tsx` | ☐ |

## 3. Faster Streamline (V32)

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| SFC-01 | Busy: open stage 2 and let suggestions load. Reload; open it in another browser | The same cards show at once, labelled "Suggested on {date}"; no new AI request in Admin → AI usage | `StreamlineAiFlowTests`, `streamlineStages.test.tsx` | ☐ |
| SFC-02 | Apply one card, then delete an item by hand. Reload | The applied card and any card about the deleted item are gone; the others stay | `StreamlineAiFlowTests`, `StreamlineSuggestionStoreTest` | ☐ |
| SFC-03 | Turn AI consent off; reopen the stage | Saved cards still show and can be applied; a note says why new ones are missing; **Suggest again** is disabled | `StreamlineAiFlowTests` | ☐ |
| SFC-04 | Admin: AI settings → **Model for Streamline suggestions** = Claude Haiku 5.5. Busy: **Suggest again** | New suggestions are logged with Haiku; summary advice uses the main or plan-building model | `StreamlineAiFlowTests` | ☐ |
| SFC-05 | Stage 2: tick a Delete, a Merge and a Keep card → **Apply selected** → **Undo** | All three apply, then all three go back; the merged task's hours and description are as before; nothing counts as brought back | `StreamlineBatchFlowTests` | ☐ |
| SFC-06 | **Apply all** on two cards; edit one item by hand; **Undo** from **Recent changes** | The other item goes back; the edited one is named "Changed since, so left as they are" | `StreamlineBatchFlowTests` | ☐ |
| SFC-07 | Apply a batch, then finish the stage (or age it past 24 hours) | No **Undo**; undoing by link is refused | `StreamlineBatchFlowTests` | ☐ |
| SFC-08 | New review at stage 1: **Draft all stages**. Open stage 3 under **Drafts for later stages**. Finish stage 1, delete an item in stage 2, finish stage 2 | One AI request; stage 3 drafts are read-only until reached, then say "Drafted before you finished the earlier stages"; none is about the deleted item | `StreamlineAiFlowTests`, `streamlineStages.test.tsx` | ☐ |
| SFC-09 | Admin: leave less than US$0.50 of budget. Busy: open a review | **Draft all stages** is disabled and says why; single-stage suggestions work | `StreamlineAiFlowTests` | ☐ |
| SFC-10 | Stage 5: **Remind me** every week on today's weekday. Open Today; wait for the reminder email; complete the task | The chip says "Reminds you every {day}"; the task is on Today and in the email; after completing it, it is gone from both | `StreamlineAutomationFlowTests`, `TodayPage.test.tsx` | ☐ |
| SFC-11 | Slow: Streamline page | "Taking twice as long as before — Tasks now take X days, up from Y days" | `StreamlineAutomationFlowTests` | ☐ |
| SFC-12 | Busy: Dashboard; the reminder email; then switch off the weekly Streamline suggestion | "This week's suggestion" shows on the Dashboard and in the email, not again for 30 days; with the switch off, neither shows | `StreamlineAutomationFlowTests`, `StreamlineListPage.test.tsx` | ☐ |
| SFC-13 | **Not now** on a suggestion; open the Streamline page in another browser | Hidden there too; returns after 90 days | `StreamlineAutomationFlowTests`, `StreamlineListPage.test.tsx` | ☐ |
| SFC-14 | Coach: Busy's participant page → a review | Read-only: no AI panel, no Draft all, no Recent changes or Undo, no reminder settings | `StreamlineAutomationFlowTests`, `AccessControlSweepTests` | ☐ |

## 4. Measuring and method (V45)

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-45-01 | Busy: complete a review that cut 6 items and brought back 1. Ask a developer to move its completion back 90 days and run the results job | **Your Streamline results** on the Streamline page shows 1 review completed and "5 (6 cut, 1 brought back)". Running the job again changes nothing | `StreamlineResultsFlowTests.ac45_01…` | ☐ |
| AC-45-02 | Same review, its step with fewer than 3 tasks finished since | Counted under "not enough data", never faster or slower | `StreamlineRulesV45Test.theOutcomeCompares…` | ☐ |
| AC-45-03 | Start one review from each place: a goal's menu, a suggestion card, AI picks, "This week's suggestion", the Monthly review link | The Excel Streamline sheet's **Started From** shows Goal or step menu, Suggestion card (with its rule), AI picks, This week's suggestion and Monthly review | `StreamlineResultsFlowTests.ac45_03…`, `StreamlineListPage.test.tsx` | ☐ |
| AC-45-04 | With only 3 users starting from AI picks in the period, Admin: Streamline page → **Streamline report** | The AI picks row says "Fewer than 5 users"; the totals still show; 30, 90 and 365 days all load | `StreamlineResultsFlowTests.ac45_04…`, `streamlineV45.test.tsx` | ☐ |
| AC-45-05 | Admin reads the report; then tries Busy's review URL | Counts only: no titles, codes or names. The review URL still says "not found". A user without the permission gets 403 from `/api/v1/admin/streamline-report` | `StreamlineResultsFlowTests.ac45_04…`, `AccessControlSweepTests` | ☐ |
| AC-45-06 | Stage 1: an item's source = Organisation, name "Finance team" → tick **This is a role, not a person**. Then type a person's name. Then set another item to Myself | The field is labelled "Person's name"; the item shows **Unnamed owner** and is listed with Not sure items in stage 2; typing a name clears it; Myself is never Unnamed | `StreamlineResultsFlowTests.ac45_06…`, `streamlineV45.test.tsx` | ☐ |
| AC-45-07 | AI drafts the owner "Funding body" with source Organisation. **Apply** it unchanged; then **Undo** the batch | The card said "Name needed…"; the item is Unnamed; Undo puts the old answer back. Check AI usage: no names were sent | `StreamlineResultsFlowTests.ac45_07…`, `streamlineV45.test.tsx` | ☐ |
| AC-45-08 | Complete a review that cut 14 and brought back 1 | The summary hint shows "You cut 14 and brought back 1…" as counts | `StreamlineRulesV45Test`, `StreamlineReviewPage.test.tsx` | ☐ |
| AC-45-09 | Complete a review that cut 10 and brought back 1 | No hint | `StreamlineRulesV45Test` | ☐ |
| AC-45-10 | Developer: `POST /api/v1/task-repeat-rules` as any signed-in user | 405; no rule is created | `StreamlineResultsFlowTests.ac45_10…` | ☐ |
| AC-45-11 | Stage 5: **Make it repeat** weekly | A rule is created, as before (SRC-07) | `StreamlineReviewFlowTests` | ☐ |
| COACH-45 | Coach: Busy's participant page | **Streamline results** shows Busy's figures read-only; another user gets "not found" for `/api/v1/coach/participants/{id}/streamline-results` | `StreamlineResultsFlowTests.aCoachReads…` | ☐ |
| AC-45-12 | This script | Every line has a recorded result and the reviewer signs below | – | ☐ |

## 5. Every release

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| A11Y | All pages above in each style, light and dark, English and Khmer, at 360px | No axe violations; no sideways scrolling; Khmer text does not clip; Undo results are announced; the Unnamed marker is text, not colour only | `e2e/streamline.e2e.ts` | ☐ |
| CI | CI on the release commit | Frontend (`npx vitest run --testTimeout=20000`, `npm run build`) and backend (`mvn verify`, coverage ≥ 94% lines) pass; SonarCloud gate passes | CI | ☐ |
| MOVE | Before upgrading, dismiss a suggestion in one browser; after, open the Streamline page there | Still hidden, now on every device | `StreamlineListPage.test.tsx` | ☐ |
| KM | Khmer reviewer checks `docs/km-review-v45.csv` (V45 strings, plus the V27, V30 and V32 Streamline strings never reviewed) | Drafts approved or corrected | – | ☐ |
| MEASURE | 30 days after release | Report KPI-01 to KPI-08 from BRD 45 §11 using the Streamline report; confirm the targets (Q-45-4) | – | ☐ |

## Sign-off

| Role | Name | Date | Result |
| --- | --- | --- | --- |
| Product owner | | | |
| UAT reviewer | | | |
| Khmer reviewer | | | |
