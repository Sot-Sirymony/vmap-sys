# UAT checklist – Build my plan (V53)

For the acceptance criteria in BRD 53.0.0 (AC-53-01 to AC-53-17). No migration. The draft API accepts the six stage
names `DREAM`, `GOALS`, `STEPS`, `TASKS`, `WHEN` and `REVIEW`. It still accepts the old names and saves them as the new
ones: `CLARIFY` and `INNER` become `DREAM`, `HELPERS` becomes `STEPS`, and `DATES` and `SCHEDULE` become `WHEN`. A
suggested step or task gains `approved`. No plan rule, save-gate rule (R-01 to R-08), AI rule or privacy rule changed.

Use account **Planner** with the data in `docs/UX_TEST_PLAN_BUILDER.md` §2. Check in English and Khmer, in light and
dark, in every interface style, on a laptop (1280 px) and on a phone (360 px).

| ID | Steps | Expected | Automated test | Result |
| --- | --- | --- | --- | --- |
| AC-53-01 | New draft → open Build my plan | Six stages; "Stage 1 of 6 · Your dream · Nothing to fix" | `PlanBuilderPage.test.tsx` (six stages) | ☐ |
| AC-53-02 | Goals done, one step without an owner | Goals shows Done; Steps shows "1 to fix" | `PlanBuilderV53.test.tsx` (marks each stage) | ☐ |
| AC-53-03 | That problem → **1 to fix** → **Show me** | Steps opens on the right goal; the owner field has focus | `PlanBuilderPage.test.tsx` (Show me goes to the field) | ☐ |
| AC-53-04 | A draft saved before V53 at stage SCHEDULE | Opens at When with all content | `PlanBuilderPage.test.tsx` (old draft), `PlanBuilderDraftFlowTests`, `PlanStagesTest` | ☐ |
| AC-53-05 | Plan checklist link with `?stage=INNER` | Your dream opens at the inner blockers panel | `PlanBuilderPage.test.tsx` (link names a stage) | ☐ |
| AC-53-06 | AI on → Suggest steps for a goal | Each has owner Me and priority Medium; no red errors | `draftModel.test.ts`, `PlanBuilderV53.test.tsx` | ☐ |
| AC-53-07 | Five suggested goals → scroll past the last → **Approve all** | A confirm naming 5, then all approved and folded; "5 suggestions approved." | `PlanBuilderV53.test.tsx` (Approve all) | ☐ |
| AC-53-08 | Look at a step | Title, owner, date and Needs several tasks; More details holds the rest | `PlanBuilderV53.test.tsx` (short step form) | ☐ |
| AC-53-09 | Four goals → Steps | Only goal 1's steps; switcher "Goal 1 of 4" | `PlanBuilderV53.test.tsx` (one goal at a time) | ☐ |
| AC-53-10 | A step without a date | No date problem on Steps; on When it shows and **Suggest dates** fills it | `PlanBuilderPage.test.tsx` (no date problem before When), `PlanBuilderV53.test.tsx` (suggests dates) | ☐ |
| AC-53-11 | One Must fix and two Should items → Check and add | Summary, Must fix with Show me, Worth a look with Accept; Add plan off until Must fix is clear | `PlanBuilderPage.test.tsx` (blocks adding), `PlanBuilderPhase6.test.tsx` | ☐ |
| AC-53-12 | Add plan | Plan added with counts, Undo and next steps; Write to new contacts when contacts were made | `PlanBuilderPage.test.tsx` (adds the plan) | ☐ |
| AC-53-13 | Plan added → **Build more** | An empty draft at Goals | `PlanBuilderPage.test.tsx` (Build more) | ☐ |
| AC-53-14 | Network off → type → a save runs | "Not saved." with **Try again**; pressing it saves | `PlanBuilderPage.test.tsx` (save fails) | ☐ |
| AC-53-15 | Type, then press the browser's Back at once | "Leave without saving?" with Stay / Leave | `PlanBuilderV53.test.tsx` (asks before Back) | ☐ |
| AC-53-16 | 3 goals and 14 steps → ⋯ → **Discard draft** | The confirm names 3 goals and 14 steps | `PlanBuilderPage.test.tsx` (names what Discard loses) | ☐ |
| AC-53-17 | 360 px → build a plan | No sideways scroll; Back / Next always visible; Things to fix full screen | manual | ☐ |

Also check:

- The stepper on a phone shows numbered dots with the current stage's name; each dot is a button with its full name.
- Problems of stages you have not reached yet do not show, except on Check and add.
- A step with **Who or what helps** in More details: its helpers and risks stay with the step, and they are listed under
  "On the steps" in **Helpers and risks for this dream**.
- Your dream with a chain check from the last 30 days shows one line, "From your check on ...", and **Open** shows the
  rest. Without one, **Not now** moves on and nothing is saved.
- **Suggest dates** does not move dates already set, keeps tasks inside their step's date, and respects Starts after.
- The plan assistant button reads "Ask the assistant about {section}" for a screen reader.
- Closing the tab with a pending save asks first (beforeunload). Leaving the page saves any pending change.
- Axe on `/dreams/{id}/plan` with Things to fix open, a ReviewableItem open, and the Approve all confirm open, in light
  and dark.
- Khmer: every string in `docs/km-review-v53.csv` reviewed.
