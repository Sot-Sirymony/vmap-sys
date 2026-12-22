# Business Requirements Document

> **Document note:** BRD **V82.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), to
> V71.0.0 to V81.0.0, and to the Streamline review as built and described in
> [VMS_BRD_Streamline_Consolidated.md](../VMS_BRD_Streamline_Consolidated.md) (BRD 27, 30, 32) and in BRD 45 and
> BRD 46. Everything in those documents stays in force unless a requirement below changes it. V82 adds **first
> principles thinking** to the Streamline review. It does not remove a stage, a rule, a field or any data, and it
> does not change the order of the five stages.
>
> **Source:** the product owner's request of 21 Dec 2026, with an eight-page summary titled "Elon Musk on How to
> Solve Any Problem: First Principles Thinking" (sixteen sections, shared as screenshots). That summary draws on
> Musk's 2012 interviews with Kevin Rose and with WIRED and on his description of a five-step engineering process.
> The summary is a conceptual reference only: no text, diagram or example from it is copied into the app, and all
> wording below and in the interface is original to VMS (CLAUDE.md, D-27-11). Checked against `main` at `1dce4ac`:
> `StreamlineReviewService.java`, `StreamlineReview.java`, the enums `StreamlineVerdict`, `RequirementSource` and
> `StreamlineOrigin`, `StreamlineStart.tsx`, `StreamlineStages.tsx` (564 lines), `StreamlineReviewPage.tsx`
> (659 lines), and the latest migration, `V161`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v82.0.0 · **Status:** Decisions D-82-1 to D-82-8
> answered (all option A, 21 Dec 2026); ready to build · **Date:** 21 Dec 2026

---

## 1. Executive Summary

The summary describes two ideas that work together.

1. **First principles.** Most people solve a problem by copying the usual answer, and the usual answer brings its old
   assumptions with it. Instead, boil the problem down to what you are sure is true, then reason up to a new answer.
   Musk's battery example: people said battery packs would always cost about $600 per kilowatt hour, but the
   materials they are made of cost about $80 on the metals market. The gap between the two was the opportunity.
2. **The five-step order.** Question each requirement and name who set it, delete, simplify, speed up, and automate
   last. Going backwards wastes the work.

VMS already has the second idea. The **Streamline review** (V27) walks a goal or a step through exactly those five
stages in a locked order, and V45 added the "name a person, not a role" rule and the add-back hint. VMS does **not**
have the first idea. Today a Streamline review starts from the steps and tasks the user has already written, so it
can only trim the old answer. It never asks:

- what result the user really wants, as opposed to the tool they assumed (the "drill, not the hole" trap);
- which beliefs about the goal are **checked facts** and which are **inherited** ("it has always been done this way");
- whether each limit is **real** (physics, a law) or **inherited** (a habit, a supplier, a usual price);
- what the thing is **made of**, and what those parts cost compared with the usual price;
- what new answer the user would build **from the parts**, and how to test it small before committing.

V82 adds one short guided stage before the five, **Boil it down**, and links its answers into them:

- **The real goal:** one sentence, the result and not the tool.
- **What you believe:** one belief or limit per line, each marked Checked, Inherited or Not sure, with where a limit
  comes from. Only checked lines may limit the plan.
- **What it is made of** (optional): the parts and their cost, against the usual cost, with the gap in words.
- **A new answer:** at least one option nobody is using, built from the checked facts, with an optional small test
  added to the plan as a task.

A **size check** at the start says when this is worth it. Small, familiar problems go straight to the five stages, as
today. Big, new or stuck ones are advised to boil it down first. Inherited beliefs then show up in **Question**
(stage 1) as items to question first, and the summary ends with **the whole review on one page**.

## 2. Project Background

### Current state (checked in the code, 21 Dec 2026)

| Area | What it does today |
|---|---|
| Start | `StreamlineStart` shows a preview (steps, tasks, estimated hours, about how many minutes) and "You will go through five stages in order: question, delete, simplify, speed up, then automate." Started from a goal or step (PLAN), a rule card (RULE), an AI pick, the weekly nudge or the monthly review (`StreamlineOrigin`). |
| Stages | `streamline_reviews` holds `stage1_state` to `stage5_state` and a reason for each. The order is a hard lock (D-27-3); a stage can be skipped only as Not needed with a reason of at least 10 characters (BR-27-3). |
| Question (stage 1) | For each step and task: requirement source (`SELF`, `PARTNER`, `MENTOR`, `COACH`, `ORGANISATION`, `NOT_SURE`), owner (a person's name; "This is a role, not a person" marks it Unnamed, V45), why (one line), verdict (`NEEDED`, `NOT_SURE`, `NOT_NEEDED`). Not sure and Unnamed are questioned first. |
| Delete, Simplify, Speed up, Automate | Archive with Restore and the add-back count; merge, reduce scope and lower estimates; cycle time, levers and a target; repeat, remind, delegate or leave manual. |
| Summary | Cut, added back, simpler (before and after counts and hours), faster, automated, the add-back hint, AI advice. 90-day results (V45). |
| AI | Stage suggestions, drafts for stage 1, Draft all, AI picks and summary advice, under the AI consent, the daily limit and the monthly cap. No names of people are sent (D-30-3). |
| Candidates | Rule cards (including the cycle-time-doubled rule) and AI picks propose what to streamline. Nothing says whether a candidate is a small problem or a big, new or stuck one. |
| Coach, admin, export | Coaches read reviews (D-27-10); the Streamline report counts results for permission holders (V45); the Excel export has a Streamline sheet. |

### Strengths of the current feature (keep)

- The five stages and their order match the method closely, and the order is enforced.
- Stage 1 already asks who set each requirement and refuses a role in place of a person (V45).
- Delete is safe: archive, Restore, undo and the add-back hint.
- Everything can be skipped with a reason, saved half-way and continued (V46).
- AI only suggests; the user applies.

### Gaps (change)

| # | Gap | Where the method points |
|---|---|---|
| G-82-1 | The review starts from the existing steps and tasks, so the best it can do is trim the old answer. There is no place to start from what is true. | Boil the problem down, then reason up (first principles). |
| G-82-2 | Nothing separates the result from the tool. A goal titled "Buy a new laptop" is streamlined as a laptop purchase, never as "write the report faster". | Write the goal as the result you want, not the tool you expect to use. |
| G-82-3 | Stage 1 asks whether an item is needed, but not which **beliefs** behind the goal are checked and which are inherited. | Mark each belief as checked or inherited; only checked lines may limit you. |
| G-82-4 | Limits (a budget, a lead time, a usual price, a rule) are not recorded or questioned anywhere. | Ask where each limit comes from; a limit from history may not apply. |
| G-82-5 | There is no way to compare what something usually costs with what its parts cost. | Separate what a thing is made of from what the market has charged for it. |
| G-82-6 | The review never asks for a new option, only for fewer and faster old ones. | Rebuild from the parts; write at least one option nobody is using; test it small. |
| G-82-7 | Every candidate is offered the same way, whatever its size. | Copy for small problems; dig down when the problem is big, new or stuck. |
| G-82-8 | The summary lists counts, not the reasoning. There is no one-page view of problem, beliefs and new answer. | Take the problem apart on one page. |

## 3. Business Objectives

| ID | Objective |
|---|---|
| BO-82-1 | A user can boil a goal or step down to checked facts and reason up to a new option in about 10 minutes, inside the Streamline review they already know. |
| BO-82-2 | Inherited beliefs and limits become visible and are questioned before anything is cut, simplified, sped up or automated. |
| BO-82-3 | Users spend that effort only where it pays: small problems keep the quick path. |
| BO-82-4 | At least one new option is tried for real, as a small test task, in a measurable share of reviews. |
| BO-82-5 | Nothing that works today gets harder: a review that skips the new stage behaves exactly as before V82. |

## 4. Project Scope & Deliverables

### Project Scope

**In scope**
- A size check when a review starts, and on rule cards and AI picks.
- A new **Boil it down** stage before stage 1, in four short parts: the real goal, what you believe, what it is made
  of (optional), a new answer.
- Beliefs and limits, each with a basis (Checked, Inherited, Not sure) and, for a limit, where it comes from.
- Parts and the cost gap, in money or hours.
- New options, with an optional small test task added to the plan.
- Links from Boil it down into stage 1 (inherited beliefs linked to items), and the add-back and order rules kept.
- Five questions as coaching prompts; optional AI suggestions of likely assumptions and parts.
- Summary: "On one page"; the coach view, the Excel export, the Streamline report and the Claude connector read the
  new answers.

**Out of scope**
- Changing the five stages, their order or their rules.
- Reviews of a dream or a vision area (D-27-2 stays).
- Live market prices: the user types costs; VMS does not look them up.
- Any mention of Elon Musk in the interface (D-27-11 stays). Credit stays in this BRD and the user guide.

### Project Deliverables

- Migration `V162` and the API for the new stage (WP1).
- The Boil it down stage and the size check (WP2, WP3).
- The links into stage 1, the one-page summary, the export, coach and report changes (WP4).
- AI suggestions for the new stage (WP5, if D-82-6 is A).
- Tests, Khmer first drafts in `docs/km-review-v82.csv`, user guide, API and CHANGELOG, and a UAT script (phase 7).

## 5. Assumptions & Constraints

### Assumptions
- Users already have open, completed and abandoned Streamline reviews; all of them must open and export after V82,
  with the new stage shown as "Not part of this review".
- A goal or step usually has fewer than 20 beliefs worth writing down; 30 is a safe upper limit.
- Most users will not know the market price of the parts of their work. Hours are allowed in place of money, and the
  parts part is optional.

### Constraints
- Follow `DESIGN.md`: one solid button per screen, status in words, no card inside a card, no emoji.
- No record is deleted. Beliefs, parts and options are removed with Undo, like other review answers; the plan is
  changed only through the existing rules (archive, not delete).
- The five stage columns (`stage1_state` to `stage5_state`) and their numbering stay as they are, so the API, the
  export, the coach view and old links are unchanged. The new stage is stored separately and shown as "Before you
  start".
- No names of people are sent to the AI (D-30-3). Beliefs are free text, so the same rule as stage 1 applies: names
  typed by the user are not sent.
- Do not copy the source summary's text or examples into the app or the coaching prompts.
- No file over 800 lines (NFR-47-06); `StreamlineStages.tsx` (564 lines) gets the new stage as its own component.
- Coverage minimums are not lowered.

### 5.3 Decisions for the product owner

| ID | Question | Options | Answer (21 Dec 2026) |
|---|---|---|---|
| D-82-1 | Where does first principles thinking live? | **A.** A new stage, **Boil it down**, before stage 1 of the same Streamline review, shown as "Before you start", with the same Done, Skip with a reason, save and continue rules. **B.** A separate "First principles" worksheet on a goal or step, outside Streamline, that can start a review afterwards. | **A** (recommended) |
| D-82-2 | Is the new stage required? | **A.** Advised, not forced. The size check recommends it for big, new or stuck problems; for a small one it is folded and "Small problem: go straight to Question" skips it with that reason filled in. **B.** Required for every new review (skip with a written reason). **C.** Optional, never recommended. | **A** (recommended) |
| D-82-3 | How is a belief marked? | **A.** Three marks: **Checked fact**, **Inherited** (true because others do it, or because it has always been so), **Not sure**. A belief can also be marked as a **limit**, with where it comes from: Physics or nature, Law or safety rule, Someone's requirement (with a person's name), Supplier or market, Habit or "the usual way", Not sure. **B.** Two marks only (Checked, Inherited), and no separate limits. | **A** (recommended) |
| D-82-4 | What it is made of, and the cost gap | **A.** An optional part: the usual cost (money or hours) and up to 12 parts with their own cost; VMS shows the parts' total, the gap and the share in words ("The parts are 13% of the usual cost."). **B.** Leave it out of V82. | **A** (recommended) |
| D-82-5 | The new answer | **A.** At least one new option is needed to finish the stage (or skip it). Each option can become a **small test**: a new task on the anchored step (or a new step on the anchored goal) with a due date, marked as a trial. **B.** Options are free text only; nothing is added to the plan. | **A** (recommended) |
| D-82-6 | AI help in the new stage | **A.** With AI on: "Suggest beliefs to check" (likely assumptions and limits for the goal's title and items) and "Suggest parts". Suggestions only, under the consent, limits and the no-names rule; Draft all covers the new stage. **B.** No AI in V82. | **A** (recommended) |
| D-82-7 | How do inherited beliefs reach the five stages? | **A.** An inherited or not-sure belief can be linked to an item in scope; on entering stage 1, linked items with no answer start at **Not sure** with the belief as "why", so they are questioned first. Checked limits are shown as read-only notes in stages 2 to 5. **B.** No links; the new stage stands alone. | **A** (recommended) |
| D-82-8 | The one-page view | **A.** The summary gains **On one page**: the real goal, beliefs (checked kept, inherited struck through), parts and the gap, the new answer and its test, then the five stages' counts. It can be copied as text and printed. **B.** No change to the summary. | **A** (recommended) |

## 6. Functional Requirements

### 6.1 WP1 Rules and data

| ID | Requirement |
|---|---|
| FR-82-01 | A review records the new stage's state (Not started, Done, Skipped) and skip reason, separately from stages 1 to 5. Reviews started before V82 read "Not part of this review" and need nothing. |
| FR-82-02 | A review records **the real goal**: one sentence, at most 300 characters. |
| FR-82-03 | A review holds up to 30 **beliefs**, each with text (at most 300 characters), a basis (CHECKED, INHERITED, NOT_SURE), an optional **limit** flag with a source (PHYSICS, LAW_OR_SAFETY, PERSON, SUPPLIER_OR_MARKET, HABIT, NOT_SURE) and, for PERSON, a person's name (as V45: a role is marked Unnamed), an optional link to one item in scope, and an order. |
| FR-82-04 | A review records an optional **usual cost** (a number and a unit: money in the user's currency, or hours) and up to 12 **parts**, each with a name and a cost in the same unit. The server returns the parts' total, the gap and the share. |
| FR-82-05 | A review holds up to 5 **options**, each with text (at most 300 characters), whether it uses something nobody is using yet, and an optional **test**: the id of the task or step created for it. |
| FR-82-06 | Creating a test makes a new task on the anchored step (or on the step chosen within the anchored goal), or a new step on the anchored goal, through the existing task and step rules, with its title from the option, a due date the user chooses, the owner "Me" and the note "Trial from a Streamline review". It is part of the plan like any other item. |
| FR-82-07 | Boil it down is **Done** when there is a real goal, at least 3 beliefs, every belief has a basis, and there is at least one option (D-82-5 A). It can be skipped with a reason of at least 10 characters, like any stage (BR-27-3), or with the size check's ready-made reason (FR-82-10). |
| FR-82-08 | The order lock extends to the new stage: stage 1 opens once Boil it down is Done or Skipped. A review started on a small problem (FR-82-10) starts with it Skipped, so the user lands on stage 1 as today. |
| FR-82-09 | Every new endpoint is scoped to the owner; another user's review answers 404 before anything else (BR-30-1). Coaches read the new stage (D-27-10); admins never see it. |

### 6.2 WP2 The size check

| ID | Requirement |
|---|---|
| FR-82-10 | When a review starts, the start preview shows a **size**, in words, with its reasons: **Big** (more than 10 open items or more than 40 estimated hours), **New** (the goal or step was created in the last 30 days and nothing in it is finished), **Stuck** (an item is Blocked, overdue by more than 14 days, or matched the cycle-time-doubled rule), else **Small**. It may be more than one ("Big and stuck"). |
| FR-82-11 | For Big, New or Stuck, the preview says "Worth boiling it down first. Start with what you are sure is true." and **Start review** opens Boil it down. For Small it says "A small problem: the usual five stages are enough." and **Start review** opens stage 1, with **Boil it down first** as a text button. |
| FR-82-12 | Rule cards and AI picks show the same size words on each card. |

### 6.3 WP3 The Boil it down stage

| ID | Requirement |
|---|---|
| FR-82-13 | The stage is one screen with four short parts in order, each with its place ("2 of 4"), Back and Next, like the V81 guided reviews; focus moves to the part's title. The stepper shows it as "Before you start: Boil it down" ahead of the five stages. |
| FR-82-14 | Part 1, **The real goal**: "What result do you want? Write the result, not the tool." The anchor's title is shown for reference. If the sentence starts with a tool word ("buy", "get", "use", "hire" or "install"), a quiet hint asks "Is that the result, or one way to get it?" The hint never blocks. |
| FR-82-15 | Part 2, **What you believe**: an editable list, one belief per line, with Add (Enter adds the next line). Each line has the three marks (D-82-3), "This is a limit" with its source, and "Link to an item" (D-82-7). Inherited lines are shown struck through in a muted style with the words "Inherited" next to them (status in words, not only style). The rule shows once: "Only checked facts may limit your plan." |
| FR-82-16 | Part 2 shows the **five questions** as short prompts beside the list, in original wording: what am I sure is true; what is this made of; who set this requirement; what happens if I delete this; what would I build if nobody had built it before. Each prompt adds an empty line that starts with it. |
| FR-82-17 | Part 3, **What it is made of (optional)**: the usual cost and its unit, then the parts with their cost; the gap is shown in words as it is typed ("The parts come to 80 of a usual 600: 13%. The other 87% is where to look for assumptions."). **Skip this part** moves on. |
| FR-82-18 | Part 4, **A new answer**: "Built from your checked facts, what would you try if nobody had done this before?" Up to 5 options. Each has "Nobody I know does it this way" and **Test it small**, which asks for a due date (and a step when the anchor is a goal) and creates the trial (FR-82-06). **Done** is the solid button. |
| FR-82-19 | Leaving the stage half-way keeps every answer (as V46). An unsaved line is kept in the browser until saved, and a save error keeps the text and says why. |

### 6.4 WP4 Links into the five stages, summary and readers

| ID | Requirement |
|---|---|
| FR-82-20 | On entering stage 1, each item linked to an Inherited or Not sure belief, with no answer yet, starts at verdict **Not sure** with the belief as its "why" and the label "From Boil it down". The user can change it as any other answer. |
| FR-82-21 | In stages 2 to 5, checked limits show as a folded, read-only list "Your real limits", so delete, simplify, speed up and automate are weighed against them. |
| FR-82-22 | The summary gains **On one page** (D-82-8): the real goal; beliefs (checked kept, inherited struck through, with the word); parts and the gap; options and their tests with the test's status in words; then the five stages' counts. **Copy as text** and **Print** are text buttons. |
| FR-82-23 | The 90-day results (V45) add: options tried (tests created) and tests finished. |
| FR-82-24 | The coach's read-only view shows the new stage and the one-page summary, with no edit, AI or test controls (D-32-13). |
| FR-82-25 | The Excel export adds a **Streamline Beliefs** sheet (review code, belief, basis, limit source, linked item code) and two columns on the Streamline sheet (Real goal, New options). Person names in limits are exported as typed by the owner. |
| FR-82-26 | The Streamline report (V45) adds counts: reviews that used Boil it down, beliefs marked inherited, tests created and finished; groups under 5 users stay hidden. |
| FR-82-27 | The Claude connector's Streamline record includes the real goal, beliefs, parts and options read-only. Changes through the connector are out of scope (see open question 2). |

### 6.5 WP5 AI help (if D-82-6 is A)

| ID | Requirement |
|---|---|
| FR-82-28 | With AI on, Part 2 offers **Suggest beliefs to check**: up to 8 likely beliefs and limits for the anchor's title and items, each with a suggested basis of Not sure (never Checked: only the user can check a fact). The user adds the ones they want. |
| FR-82-29 | Part 3 offers **Suggest parts**: up to 8 parts for the real goal, with no costs (the user types them). |
| FR-82-30 | Suggestions use the Streamline suggestions model (D-32-3), the consent, daily limit and monthly cap, are saved with a fingerprint like other stage suggestions (D-32-1) and are covered by Draft all. No names of people are sent; the user's own belief text is sent only after names typed in a limit's person field are removed. When AI cannot run, the stage works fully and says why. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-82-01 | One solid button per screen: Next on parts 1 to 3, Done on part 4. |
| NFR-82-02 | Basis, limit source, size and test status are shown in words; colour and strike-through are only a second signal. |
| NFR-82-03 | Keyboard only: the belief list (add with Enter, mark, link, remove with Undo), the parts and the options work without a mouse. |
| NFR-82-04 | WCAG 2.2 AA in every interface style, mode and language, checked with axe in the Streamline e2e test. |
| NFR-82-05 | A review with 30 beliefs, 12 parts and 5 options loads in under 1.5 seconds on the server (as SR-NFR-03). |
| NFR-82-06 | Every new string has a Khmer first draft in `docs/km-review-v82.csv`; nothing clips at 360 px. |
| NFR-82-07 | No change breaks the existing review, its order, the coach view, the report, the export or the connector. A review that skips Boil it down behaves exactly as before V82 (BO-82-5). |
| NFR-82-08 | No names of people are sent to the AI, checked by tests (SA-NFR-01). |
| NFR-82-09 | No file over 800 lines; `mvn verify` coverage gates and SonarQube pass. |

## 8. User Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-82-01 | Starting a review on a goal with 15 open tasks says "Big" and opens Boil it down; on a step with 3 tasks it says "Small" and opens Question, with Boil it down Skipped. |
| AC-82-02 | Boil it down cannot be marked Done without a real goal, 3 beliefs each with a basis, and one option; it says what is missing. Skip needs a reason of 10 characters or more. |
| AC-82-03 | A belief marked Inherited and linked to task T-005 makes T-005 start at Not sure in Question, with the belief as its why. |
| AC-82-04 | Usual cost 600 and parts 30, 20, 30 show "The parts come to 80 of a usual 600: 13%." |
| AC-82-05 | Test it small on an option creates one task with that title and due date on the anchored step; it shows on Today on its date and in On one page with its status. |
| AC-82-06 | Stage 1 cannot be opened before Boil it down is Done or Skipped, and stages 2 to 5 keep their order. |
| AC-82-07 | A review started before V82 opens, continues, completes and exports as before, with "Not part of this review". |
| AC-82-08 | With AI on, Suggest beliefs to check adds nothing until the user picks; every suggestion arrives as Not sure. With AI off, the stage says why and works fully. |
| AC-82-09 | A coach sees the new stage and On one page read-only; an admin cannot see them. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-82-1 to D-82-8 | Answered 21 Dec 2026: all option A |
| 2 Rules and data | WP1: FR-82-01 to FR-82-09 | Migration `V162`, the new stage's API, order lock, trial tasks |
| 3 Size and stage | WP2 and WP3: FR-82-10 to FR-82-19 | The size check and the Boil it down stage |
| 4 Links and readers | WP4: FR-82-20 to FR-82-27 | Stage 1 links, real limits, On one page, results, coach, export, report, connector |
| 5 AI | WP5: FR-82-28 to FR-82-30 | Suggest beliefs and parts, Draft all (only if D-82-6 is A) |
| 6 Verify | Tests, Khmer drafts, UAT script | AC-82-01 to AC-82-09 checked |

### Data (proposed, migration `V162`)

| Table or column | Purpose |
|---|---|
| `streamline_reviews.ground_state`, `ground_reason`, `real_goal`, `usual_cost`, `cost_unit` | The new stage's state and skip reason; the real goal; the usual cost and its unit (MONEY or HOURS) |
| `streamline_beliefs` | `review_id`, `text`, `basis`, `is_limit`, `limit_source`, `owner_name`, `owner_unnamed`, `item_id` (nullable, an item of the same review), `sort_order`, timestamps |
| `streamline_parts` | `review_id`, `name`, `cost`, `sort_order` |
| `streamline_options` | `review_id`, `text`, `nobody_uses`, `test_task_id` or `test_step_id` (nullable), `sort_order` |

All four go with the review and with the account; none deletes plan data.

### API (proposed, under `/api/v1/streamline-reviews/{id}`)

| Endpoint | Purpose |
|---|---|
| `GET /ground`, `PUT /ground` | Read or save the real goal, the usual cost and its unit |
| `POST /beliefs`, `PUT /beliefs/{beliefId}`, `DELETE /beliefs/{beliefId}`, `PUT /beliefs/order` | Beliefs (DELETE removes an answer, not plan data) |
| `POST /parts`, `PUT /parts/{partId}`, `DELETE /parts/{partId}` | Parts; the answer carries the total, gap and share |
| `POST /options`, `PUT /options/{optionId}`, `DELETE /options/{optionId}`, `POST /options/{optionId}/test` | Options and their small test |
| `POST /stages/0/complete`, `POST /stages/0/not-needed` | Finish or skip Boil it down, as for the other stages |

**Build note (Phase 2):** finishing and skipping were built as `POST /ground/complete` and `POST /ground/not-needed`, not `/stages/0/...`, so the stage numbers 1 to 5 keep their meaning in the API and the export. There is no `GET /ground`: the review itself carries `ground`. Archived beliefs, parts and new answers come back with `POST .../{id}/restore`. Starting a review gains `boilItDown`; without it the stage is skipped.

**Build note (Phases 3 to 6):** the size reasons come from the server in English words (for example "18 open items"); the fixed reasons have Khmer entries, the ones with a number do not yet. Stage 0 suggestions use the existing suggestion endpoints with stage 0, not new ones. The export keeps one Streamline sheet and adds a Streamline Beliefs sheet. The nav due counts were moved from `aria-label` to hidden text so the e2e axe checks pass.
| `GET /streamline-reviews/preview` | Gains `size` and `sizeReasons` |

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| The review feels longer | The size check keeps small problems on today's path; the stage is four short parts with a count; part 3 is optional; everything saves as you go. |
| Users mark everything Checked | Checked is never the default; AI suggestions arrive as Not sure; the prompt "If the honest answer is 'everyone says so', it is inherited" sits by the marks. |
| A cost gap reads as a promise | The gap is worded as "where to look", never as a saving; costs are the user's own figures. |
| Trial tasks clutter the plan | A test is created only on request, one per option, marked as a trial; it can be archived and restored like any task. |
| Sensitive names reach the AI | The person field of a limit is never sent; tests check the request body. |
| Copyright | The source summary is a reference only; prompts and examples are original, and the battery and rocket figures appear only in this BRD, credited. |
| Old reviews break | The five stage columns are untouched; old reviews read "Not part of this review"; AC-82-07 is tested. |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Answers D-82-1 to D-82-8, runs UAT |
| Content advisor | Checks that the prompts keep to the method in original wording and copy nothing from the source summary |
| Khmer reviewer | Reviews `docs/km-review-v82.csv` |
| Developer (Claude Code) | Builds phases 2 to 5, tests and documentation |

### Open questions

1. Should Boil it down also be offered outside Streamline, from a stuck obstacle (V80) or a dream (V56)? (Proposed:
   not in V82; reuse the same parts later if asked for.)
2. Should the Claude connector be able to write beliefs and options? (Proposed: read-only in V82.)
3. Should the size thresholds (10 items, 40 hours, 30 days, 14 days) be settings? (Proposed: fixed in V82; review
   after UAT.)
4. Should a test that finishes ask "Did it work?" and offer to replace the old steps with it? (Proposed: later; the
   90-day results show whether tests are finished first.)

### Method map (for the content advisor)

How each part of the source summary maps to VMS. Wording in the app is original; the section numbers refer to the
source summary.

| Source section | Idea | In VMS |
|---|---|---|
| 01, 12 | Analogy is quick and fine for small problems; first principles costs more effort | Size check, FR-82-10 to FR-82-12 |
| 02, 03 | A first principle rests on nothing else; tell facts from assumptions | What you believe, three marks, FR-82-15 |
| 04 | Break it down, check each part, reason up | The four parts of Boil it down |
| 05, 06 | Ask what the thing is made of and what the parts cost | What it is made of, FR-82-17 |
| 07 | Want the result, not the tool | The real goal, FR-82-14 |
| 08 | Real limits and inherited limits | Limit and its source, FR-82-03, FR-82-21 |
| 09 | Rebuild from the parts | A new answer, FR-82-18 |
| 10, 11 | The five steps, in order; going backwards wastes the work | Stages 1 to 5 (V27), unchanged; order lock extended, FR-82-08 |
| 13 | The problem on one page | On one page, FR-82-22 |
| 14 | Five questions that find an assumption | Prompts, FR-82-16 |
| 15 | Test the new answer small before committing | Test it small, FR-82-06, FR-82-18 |

## 12. Project Sign Off Sheet

### Signatories

| Role | Name | Date | Signature |
|---|---|---|---|
| Sponsor | | | |
| Product owner | | | |
| Content advisor | | | |
| Khmer reviewer | | | |
