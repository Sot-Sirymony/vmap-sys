# UX review of BRDs V67, V68 and V69

17 Dec 2026 · Reviewer: BA (with Claude Code) · For: Product owner, Sponsor, Content advisor

This review checks the three gap BRDs for clarity, user flow, gaps and conflicts, consistent terms and testable
acceptance criteria. The corrected BRDs are published in place as
[67.0.1](VMS_BRD_V67.0.0.md), [68.0.1](VMS_BRD_V68.0.0.md) and [69.0.1](VMS_BRD_V69.0.0.md); the 67.0.0, 68.0.0 and
69.0.0 drafts are in git (`f0b454f`). Requirement IDs are kept; two are added (GW-FR-16, GW-FR-17).

## 1. Findings and fixes

Type: **C** clarity · **F** user flow · **G** gap · **X** conflict · **T** terms · **A** acceptance criteria.

| Version | Requirement ID | Type | Problem | Suggested fix (applied) | UX/UI benefit |
| --- | --- | --- | --- | --- | --- |
| All | – | T | The same thing has different names across the three BRDs: "top dream step" / "Next dream step"; "4th-task dialog" / "3-task dialog"; "planned-step completion" / "steps done %"; "full chain check" / "full check"; "Hide Wisdom" / "Hide the wisdom tools"; "period" / "month"; partner "status" / "stage" | One glossary for all three (V67 §5.3) with a "Do not write" column; every BRD uses it | Users meet one name per thing on every screen; translators and testers work from one list |
| All | – | G | No shared rules for defaults, saving, errors, empty states or time format, so each requirement invented its own (or none) | Screen rules UX-01 to UX-07 (V67 §5.3): optional = empty and never blocking; one-tap saves with Undo; a plain error sentence next to the field; empty states with one link; "2 h 15 min" | Predictable behaviour; no bare "400" or blank sections |
| All | Weekly summary | X / F | V67 adds streak and open conflicts, V68 adds Tasks done % and stage changes, V69 adds chains, changes made and hours. No BRD says where they go, so the summary grows into a long list of 20+ lines | New GW-FR-17: five fixed groups (This week, Dream and chains, Partners and gaps, Wisdom, Setbacks and passion); This week open, others folded with a count; each BRD names its group | The weekly summary stays scannable; the key numbers are seen first |
| All | Growth metrics | C / X | V67 says "for a chosen month", V68 "for the chosen period", V69 "in the month". 90-day retention appears in all three under different BO numbers. "Active user" is defined only in V67 | Month everywhere (UTC on this report); "Active user" in the glossary; retention shown once in a Shared section; every figure written as numerator ÷ denominator | Admins see one report with no repeated figures; each number can be checked |
| All | "One sitting" | T | V68 caps session time at 24 h; V69's vision map time has no cap and a garbled formula | One sitting = under 24 h, in the glossary; used by both | Comparable time figures |
| V67 | GW-FR-01 | A / C | No leap-year case; "each one expandable" does not say what is shown by default | Folded section **Extra reading (optional)**; leap-year test AC-67-03 | Optional reading does not push the main routine down |
| V67 | GW-FR-02 | C | Says verses "can be selected" but not what happens on a second tap, or when the user also types a reference | Tap = choose, tap another = replace, tap again = clear; typing by hand = text-only reference | One tap to capture a verse; no hidden state |
| V67 | BR-67-2 / AC-67-04 | F | A wrong chapter or verse just returns 400 | Exact messages: "Proverbs has 31 chapters. Pick a chapter from 1 to 31." and the verse equivalent | The user knows how to fix it |
| V67 | GW-FR-03 | A | Search on verse text had no test | AC-67-07 | Testable |
| V67 | GW-FR-04 | F / C | A long button "where a life area is picked", listing places, with no confirm or way to avoid nagging | The last item of every life area picker; a confirm that names what will be added; hidden when all five exist | Offer only where relevant; never interrupts |
| V67 | GW-FR-05 | C | "{done} of 4 (Execute is optional)" next to five visible steps is confusing; Execute had both "Finished?" and "Done"; "saved as on Tasks" was vague; top-3 items can be steps, which have no scores | "{n} of 4 required steps done" with an **Optional** tag on Execute; tasks get the three scores saved on change; steps get a Done tick only; empty state | A clear progress line and no duplicate controls |
| V67 / V69 | GW-FR-05, DC-FR-05 | X | Does the dream step count toward the limit of 3? Not stated; adding it to Today could trigger the Top 3 is full dialog | BR-67-6 / BR-69-6: the Next dream step is never one of the top 3 | No surprise dialog; the dream step is always shown |
| V67 | GW-FR-06 | F | No error when Other is picked with no text; old free-text entries not mapped | Error sentence; old text matching a quality shows as that quality | Old data reads cleanly in the new view |
| V67 | GW-FR-07 | A / C | No tie rule; AC said "kindness **or** graciousness", which cannot be tested; hidden when empty | Tie → order Honesty, Kindness, Generosity, Graciousness; AC names Kindness; empty-state line | Testable; the user learns how to fill the card |
| V67 | GW-FR-08 | F | "Asked when marked Resolved" implies an extra dialog | An inline optional Outcome box under the status | One less step to resolve a conflict |
| V67 | GW-FR-09 | A | No test, no length error | Counter, error sentence, AC-67-20 | Testable |
| V67 | GW-FR-10 | C | "Streak at the week's end" is undefined for the current week; list order not given | Past week: "Streak on Sunday"; current: "Streak today"; oldest conflict first; link to each entry | Correct figure every day of the week |
| V67 | GW-FR-11 | C / X | One long requirement with three ideas; "It still fits" button **and** a "Vision still fits?" field ask the same thing; uses "monthly summary" and "Monthly Review" as if they were one; nothing when there is no current dream | Split into GW-FR-11 (vision card) and new GW-FR-16 (Focus next month); one vision check (D-67-9); "Opens on {date}" text; empty state | One question, one answer; clear opening date |
| V67 | GW-FR-12 | F | Complete days (0–7) and three percentages (0–100) drawn on one chart | Two charts: **Routine** (bars) and **Progress** (lines, legend toggles); gaps, not 0, for empty weeks | Readable chart; no false zeros |
| V67 | GW-FR-13 | G | No rule for changing the hour after today's reminder went out; time zone not shown; the order of reminder rows (V68 adds one) undefined | BR-67-7 (once a day); time zone line with Change; fixed row order | No duplicate reminders; the user knows which clock is used |
| V67 | GW-FR-14 | C | BO definitions mix wording and formulas; "Each figure shows its target" with no met / not met | Numerator ÷ denominator for each; "Target met" / "Below target"; "Updated {time}" | Admins can read and trust each figure |
| V67 | GW-FR-15 / D-67-8 | T / G | Two names for the setting; unclear what is hidden (weekly summary lines, Routine chart, morning reminder that opens the Daily Log) | One name; full list of what hides; the morning reminder links to Today; Today's top 3 and the Next dream step stay | Hiding the wisdom tools leaves no dead links |
| V67 | AC-67-17 | A | Tested What happened? and Outcome on a **verse**, which has neither | Tests the daily entry and the relationship entry | The test checks the real rule |
| V67 | AC-67-06 | T | "The 3-task dialog" | "Top 3 is full dialog" | One name |
| V67 | §11 | A | Seven requirements had no test (GW-FR-03, 06, 08, 09, 12, 15 partly, leap year) | 36 tests, each with a Covers column | Every requirement can be signed off |
| V68 | GM-FR-01 | F / C | "Opens a short note box before saving" reads as a pop-up; it also mixed a hidden tracking rule into a screen requirement | Inline optional note with Save; Edit note later; tracking moved to BR-68-9 | One fewer dialog; screen and data rules apart |
| V68 | GM-FR-02 | F | A date picker for a week makes users find a Monday | This week / Next week / Pick a week… / Clear; a hint shows the due-date week when empty | One tap for the common case |
| V68 | GM-FR-03 | C | "Tasks gets a view"; "untick and tick follow the normal status rules (a goal stays as it is)" is vague; no empty state | A named view; tick = Completed with Undo; untick = previous status; step and goal never change (BR-68-7); chip **Planned** / **By due date**; empty-state line | The user can see why each task is listed and undo a slip |
| V68 | D-68-4 vs BR-68-4 | X | The decision says a partner **or** a helper; the rule allows one of **each**; GM-FR-04 says one of three | One source, of one type: Partner, Helper or Text; switching clears the others with Undo; DB check | One clear answer to "who fills this gap?" |
| V68 | GM-FR-04 | C / F | Label "Who or what can supply it" is long; "Add as a partner" created a partner silently with no name | Label **Source** with that question as the hint; **Add as a new partner** opens the form with the name filled | Short label; nothing created behind the user's back |
| V68 | GM-FR-05 | A | No reopen test; "folded" without a label | **Close gap** / **Reopen**; **Closed ({n})**; AC-68-21, 22 | Testable |
| V68 | GM-FR-06 | T | "Resource kind" clashes with Helper *kind* (V38) | **Resource type**; hidden for skill gaps | No two meanings for one word |
| V68 | D-68-3 / GM-FR-07 / AC-68-08 | X | Stores **status** changes but shows "In talks → Agreed", which are **stages**. Active → Completed would show "Agreed → Agreed" | Store status; show and count only stage changes; panel named **Stage history** | No meaningless history lines; BO-3 uses the stage |
| V68 | GM-FR-08 | C | "Partner changes" next to the existing "partner updates" reads as a duplicate; "the engine counts a status change" repeated what already happens | **Stage changes** in the Partners and gaps group beside the kept "partners edited" count; redundant sentence removed | Two lines that clearly mean different things |
| V68 | GM-FR-10 | C | "With a kind line" is not a requirement | Exact text for up, same and down, tested by AC-68-26 to 28 | The tone is fixed before build, and testable |
| V68 | GM-FR-11 | C | "Chosen period"; BO-3 wording mixes base and condition | Month; numerator ÷ denominator; pre-V68 users left out with a note | Figures can be checked |
| V68 | GM-FR-12 | T | Three wordings: "Monday: plan your week", "Plan this week's tasks", "This week's plan" | Row **Plan your week (Mondays)**; subject "Plan your week"; link **Open this week's plan** | Consistent labels from settings to email to page |
| V68 | V146 | G | `first_opened_at` on the completion row, which may not exist until completion | Note to settle in design (completion row or a small `module_opens` table) | Avoids a build-time surprise |
| V68 | §11 | A | GM-FR-02 bulk, GM-FR-03 tick / untick / empty, GM-FR-05 reopen, GM-FR-06, GM-FR-09, GM-FR-10 down / same and GM-FR-12 default had no test | 32 tests with a Covers column | Every requirement can be signed off |
| V69 | D-69-1 / DC-FR-01 | C | "Down 3" — users may read lower as worse (high = holds you back); two change numbers per chain (since first, since last) | Plain words: "3 points lower. This chain is losing its hold."; one change number; history line for the rest | Users understand progress at a glance |
| V69 | D-69-2 / DC-FR-02 / BR-69-2 | X | The support box is triggered by a score of 9–10 but is also listed on the Quick check, which goes only to 5; three names ("help line", "help lines", "support message") | Support box on the Full check result only; the **Not-therapy line** everywhere listed; two names only | Correct trigger; clear copy for content review |
| V69 | DC-FR-03 | F | Three prompts "above its fields" make a block of text to read | Each prompt is its field's hint; **Show an example** per field | Less reading; help sits where it is needed |
| V69 | D-69-4 / DC-FR-04 | C / F | "Becomes the current week's action when the week matches" is unclear (the old field has no week); no quick way to repeat last week | Copy once on first open; keep the old field in step; **Use again** | Old data kept; one tap to repeat an action |
| V69 | DC-FR-05 / D-69-5 | G / F | **Choose another** undefined; **Done** with no undo; card **hidden** with no dream or no open step; GS-FR-12 suggests only steps planned this week, so the card would vanish for many users | Defined list and sync with the Daily Log; Undo; two empty states with links; fallback rule D-69-9 "Not planned for this week" | The day always starts with a next step or a clear way to get one |
| V69 | DC-FR-06 | A | No test for an empty next step | AC-69-21 | Testable |
| V69 | DC-FR-07 | G | No empty state before the first Full check; hours format only for one line | Empty state with link; UX-04 applies everywhere | No blank section; one time format |
| V69 | DC-FR-08 | C | "A tick with its date": can the date change? Untick? | "Made on {date}" with Change date; untick clears | Users can fix a wrong date |
| V69 | DC-FR-09 | T | "{n} of 5" hard-codes five while Q-69-1 may add two engines | "{n} of {total}" | No rewording when the list grows |
| V69 | DC-FR-10 | C | "NFR-02 median days and the median of (first step saved − dream created) in minutes, for vision maps made in one sitting" cannot be built as written; daily planner time repeated from V67 | Vision map time = median minutes, dream created → first step saved, one sitting; daily planner time points to Wisdom BO-5 | A figure that can be computed and is not shown twice |
| V69 | DC-NFR-02 | C | Says the help line "follows owner only" — it is not user data | The support box stores nothing | Accurate privacy rule |
| V69 | AC-69-15 | T | "Open the Monthly Review" vs "monthly summary" in the requirement | Glossary: the summary is the top of the Monthly Review page | One meaning per name |
| V69 | §11 | A | No tests for a rise, the Quick check, the default support line, Choose another, Done, the fallback rule, the empty states, Hide the wisdom tools or untick | 29 tests with a Covers column | Every requirement can be signed off |

## 2. Main changes between V67, V68 and V69

**What each BRD covers**

- **V67 – Wisdom** fixes the **daily routine**: the Daily Log becomes five steps (Read, Capture, Plan, Execute,
  Reflect), verses are picked by tap, and the weekly and monthly summaries, dashboard and reminders gain what the
  Wisdom BRD asks for. It also builds the **shared pieces**: Growth metrics, the 12-week charts, reminder hours and,
  after this review, the glossary, screen rules and weekly summary groups.
- **V68 – Super-achiever** fixes the **week and partners**: tasks can be planned into a week (This week's plan,
  Tasks done %), partner stage changes are recorded, and goal gaps get a real source (partner, helper or text), a
  close action and a resource type. It **adds to** V67's report, chart, reminders and summary.
- **V69 – Dream conversion** fixes the **chains and the dream's next step**: chain change over time, the Not-therapy
  line and support box, guided prompts, a weekly chain action with history, and the Next dream step at the top of
  Today. It also **adds to** V67's report and summary and reads V68's stage history.

**What this review changed**

1. **One vocabulary** for all three (V67 §5.3), with 22 defined terms and a "Do not write" column.
2. **Seven screen rules** (UX-01 to UX-07) for defaults, saving with Undo, error messages, time format, empty states,
   labels and access.
3. **Four conflicts fixed**: gap source (V68), partner status vs stage (V68), support box on a 1–5 check (V69), and
   whether the dream step counts in the top 3 (V67 ↔ V69).
4. **Shared screens defined once**: weekly summary groups (new GW-FR-17), Routine and Progress charts, reminder row
   order, Growth metrics sections with retention shown once.
5. **Simpler flows**: one-tap week planning, inline notes and outcomes instead of dialogs, one vision check instead of
   two, prompts as field hints, **Use again**, and empty states with a link instead of hidden cards.
6. **Testable**: every requirement now has at least one acceptance test, with a Covers column (36 + 32 + 29 tests).

## 3. Decisions for the product owner

The corrections add these proposed decisions; each BRD marks them as proposed:

| ID | Decision |
| --- | --- |
| D-67-9 | One vision check per month (the separate "Vision still fits?" field is dropped) |
| D-67-10 / Q-67-6 | Weekly summary in five groups; existing lines move into groups, nothing removed |
| D-68-4 (changed) | A gap has one source: partner, helper or text |
| D-68-3 (changed) | History is shown as stage changes only |
| D-69-2 (changed) | Support box on the Full check result only |
| D-69-9 | Next dream step falls back to the first open step when none is planned this week |
