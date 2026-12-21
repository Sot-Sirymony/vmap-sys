# Business Requirements Document

> **Document note:** BRD **V79.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VisionMappingManagementSystem_v70.0.0.md](BRD_VisionMappingManagementSystem_v70.0.0.md), and to
> V71.0.0 to V78.0.0. Everything in those documents stays in force unless a requirement below changes it. It changes
> V8.1 FR-79 to FR-84 and BR-61 (Strengths and Gaps), and the V66 GS-FR-20 "By goal" view.
>
> **Source:** the product owner's request of 21 Dec 2026: "Strengths & gaps is difficult to use and too complex.
> Redefine the business requirements so it is easy to define strengths and gaps." Checked against `main`:
> `frontend/src/pages/StrengthsPage.tsx`, `components/strengths/StrengthItemForm.tsx`, `GapCoverDialog.tsx`,
> `components/growth/GapsByGoalPanel.tsx`, `backend/.../SelfAssessmentService.java`, `StrengthsProfileService.java`
> and migration `V71__strengths_and_gaps.sql`.
>
> **Document ID:** BRD_VisionMappingManagementSystem_v79.0.0 · **Status:** Decisions D-79-1 to D-79-4 answered; phases 2 and 3 built, awaiting UAT
> (21 Dec 2026); ready to build · **Date:** 21 Dec 2026

---

## 1. Executive Summary

Strengths and Gaps asks a simple question: for this dream, what do I bring, and what do I lack? The method behind
it is sound. The page around it is not easy to use.

To add **one** item today a person fills a form of 7 inputs: type, description, a required real example, a required
relevance dropdown, and three outside-view fields. To cover a gap they choose from 5 ways, two of which name course
modules ("leverage map", "Multiply Your Effort module"). The page also hides a **second, separate gap list** behind
a "By goal" toggle, and has two solid buttons ("Add" and "Save this profile") where `DESIGN.md` allows one.

V79 keeps the method, the data and every rule that matters, and makes the page quick:

- **Add in one line.** A type switch, one text box and **Add**. The example and the outside view become optional
  details, asked for afterwards.
- **One tick for relevance.** "Matters a lot to this dream" is on by default.
- **One page.** Strengths, then gaps, then "Gaps by goal" folded below. No toggle.
- **Plain gap covering.** Five ways in everyday words, with sensible defaults, no module names.
- **One clear next step.** A one-line summary at the top says what is left, and the only solid button is Add.

## 2. Project Background

### Current state (checked in the code, 21 Dec 2026)

| Area | What the page does today |
|---|---|
| Add form | 7 inputs always shown: Strength / Gap toggle, "What do you bring?", **required** "Evidence: one real example", **required** relevance dropdown (3 levels), "Who said it?", "What did they say?", "Do you agree?" |
| Save rule | BR-61: no example, no save. The API (`@NotBlank evidence`) and the database (`evidence NOT NULL`) both refuse it |
| Lists | "What I bring" (high relevance only), "What I lack, and how each gap is covered" (high only), "Recorded only" (the rest) |
| Edit | The pencil copies the item into the add form at the top and scrolls there |
| Cover a gap | Dialog with 5 radio options: Partner, Delegate or automate, Resource, Learn it myself (at most 2 at a time, BR-62), Accept it. Hints name course modules. Learn needs a goal and a date with no default |
| Second list | A "Strengths and gaps / By goal" toggle switches to `GapsByGoalPanel`: skill and resource gaps per goal, each with a source (V66, V68). Separate data, separate rules |
| Profile save | A solid "Save this profile" button stores a snapshot for a later comparison and a 12-week retake reminder. Items are already saved as they are added, so the button reads as "save my work" |
| Other parts | An info box, a rule line about inner blockers, Work Style suggestions that only fill the form, a "What changed" card, "Move to inner blockers" for six-chain weaknesses |
| Solid buttons | "Add" and "Save this profile" (plus the empty-state button): breaks the one-primary-button rule |

### Strengths of the current feature (keep)

1. **A sound method.** Strengths first and no score (NFR-11). Only a gap that matters a lot needs a plan.
2. **Gaps lead to action.** Covering a gap creates the real record: a partner, a learning step, a leverage row or a
   resource row.
3. **The limit on "Learn it myself" (BR-62).** It stops people trying to fix every gap themselves.
4. **Honest reflection.** Evidence, the outside view and "Outside view differs" make people check their own story.
5. **Progress over time.** Snapshots, "What changed since" and the 12-week retake.
6. **Joined to the rest.** Work Style suggestions, the six-chain check, inner blockers, the Plan checklist and the
   connector (`self_assessment` kind) all use it.

### Gaps and complexity (change)

| # | Problem | Effect |
|---|---|---|
| G1 | 7 inputs to add one item; 2 required before Add works | Slow; people stop after one or two items |
| G2 | The example is required up front | Blocks a quick list; the honest example is easier to write later |
| G3 | Relevance is a 3-level dropdown with no default | One more decision per item; "matters some" and "matters little" behave the same |
| G4 | The outside view is always on screen | Looks required; makes the form long on a phone |
| G5 | Edit scrolls to the top form | People lose their place in the list |
| G6 | Cover hints name course modules; Learn has no defaults | Hard to choose; extra typing |
| G7 | Two gap lists behind a toggle | People do not know which list to use or that the second exists |
| G8 | "Save this profile" is solid and sounds like "save my work" | Confusion; two solid buttons |
| G9 | Suggestions only fill the form | A suggestion still needs the full form |
| G10 | No summary of what is left | People cannot see when they are done |

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-79-1 | Adding is fast | Inputs needed to add one item | 2 (type and text), from 7 shown and 4 required |
| BO-79-2 | A first profile is quick | Time to add 3 strengths and 3 gaps (moderated test) | Under 2 minutes |
| BO-79-3 | Gaps get a plan | Clicks to cover a gap with a partner | 3: Cover it, type a name, Save |
| BO-79-4 | One clear page | Toggles and solid buttons on the page | No toggle; one solid button |
| BO-79-5 | Nothing is lost | Existing items, covers, snapshots and goal gaps after the release | All kept, unchanged |

## 4. Project Scope & Deliverables

### Project Scope

**In scope:** the Strengths and Gaps page (`/strengths`), its add and edit forms, the gap-cover dialog, the
"Gaps by goal" section, the profile summary and snapshot, the API and database rule for evidence and relevance,
the completeness rule, Khmer drafts for new text, and tests.

**Out of scope:** the data models themselves (self-assessment items, goal gaps, covers, snapshots); the
Obstacles, Helpers and Inner blockers pages; Work Style and the six-chain check; the coach view (items stay private,
BR-64); merging the two gap lists into one data model (a later BRD if needed).

### Project Deliverables

1. This BRD with decisions D-79-1 to D-79-4 answered.
2. Backend: evidence optional, relevance defaulting to "Matters a lot", a completeness rule that counts missing
   examples, and a migration.
3. The rebuilt page, form, dialog and sections.
4. Tests, Khmer drafts and a short moderated task test plan.

## 5. Assumptions & Constraints

### Assumptions

- People add items first and refine them later; a nudge is enough to get the example written.
- Most items people bother to write matter a lot to the dream.

### Constraints

- `DESIGN.md`: one primary button per screen, status in words, no card inside a card, no emoji.
- No data migration that changes existing values; old LOW and MEDIUM items keep their value.
- Coverage minimums are not lowered (CLAUDE.md).
- The connector's `self_assessment` kind keeps working, with the same optional fields as the page.

### 5.3 Decisions for the product owner

| ID | Question | Answer (21 Dec 2026) |
|---|---|---|
| D-79-1 | Is the example (evidence) still required? | **Optional, nudged.** Items without one show "No example yet" and an "Add an example" action. The profile is complete only when every item that matters a lot has an example (changes BR-61). |
| D-79-2 | How is relevance chosen? | **One tick, on by default:** "Matters a lot to this dream". On saves HIGH; off saves MEDIUM. Old MEDIUM and LOW items show as off and keep their value unless the tick is changed. |
| D-79-3 | How are the two gap lists shown? | **One page, two sections.** No toggle. "Gaps by goal" sits below, folded, with its count. Both data sets stay as they are. |
| D-79-4 | What happens to "Save this profile"? | **Renamed and secondary:** "Save a snapshot to compare later", outlined, with one line saying what it does. The 12-week reminder and "What changed" stay. |

## 6. Functional Requirements

### 6.1 WP1 Rules and data

| ID | Requirement |
|---|---|
| FR-79-01 | The example (evidence) is optional on create and update, in the API and the database. A blank example is stored as no example (D-79-1). |
| FR-79-02 | Relevance is optional in the API and defaults to HIGH ("Matters a lot") when not sent (D-79-2). |
| FR-79-03 | The profile reports `missingExamples`: the number of active items that matter a lot and have no example. |
| FR-79-04 | A profile is complete when it has at least one strength, at least one gap, every gap that matters a lot is covered, and `missingExamples` is 0 (changes BR-61). |

### 6.2 WP2 Add and edit

| ID | Requirement |
|---|---|
| FR-79-05 | **Quick add.** One row: a "Strength / Gap" switch, one text box ("What do you bring?" or "What do you lack?"), and **Add**, the page's only solid button. Enter adds. The text box clears and keeps focus, so the next item can be typed straight away. |
| FR-79-06 | A quick-added item matters a lot and has no example. A short note under the row says so: "Added items matter a lot. Add an example or change it with Edit." |
| FR-79-07 | **Edit in a dialog.** The pencil opens a dialog with: the switch, the text, "One real example (optional)", the "Matters a lot to this dream" tick, and a folded "Someone else's view (optional)" with who said it, what they said and whether you agree. The list keeps its place. |
| FR-79-08 | An item without an example shows "No example yet" in words and an "Add an example" text button that opens the edit dialog. |
| FR-79-09 | Work Style suggestions add the item in one click ("Add"), then say "Added. Add an example when you can." The suggestion disappears once added. |

### 6.3 WP3 Lists and summary

| ID | Requirement |
|---|---|
| FR-79-10 | **Summary line** at the top, in words: "{n} strengths · {n} gaps · {n} gaps need a plan · {n} need an example", or "Complete" when FR-79-04 holds. |
| FR-79-11 | Sections in this order: What I bring; What I lack (each gap that matters a lot shows how it is covered, or "Cover it"); Recorded only (folded, with its count); Gaps by goal (folded, with its count). |
| FR-79-12 | The dream picker is shown only when there is more than one dream. |
| FR-79-13 | The info box goes. The inner-blocker rule line stays, as one line under "What I lack". |
| FR-79-14 | "Move to inner blockers" stays on six-chain weaknesses, as a text button. |

### 6.4 WP4 Covering a gap

| ID | Requirement |
|---|---|
| FR-79-15 | The cover dialog offers the same five ways in plain words: **Ask someone to help** (Partner), **Learn it myself**, **Hand it off or automate** (Delegate), **Get a resource**, **Accept it**. Hints say what is created without module names. |
| FR-79-16 | "Ask someone to help" needs only a name. The support type is optional and defaults to Other. |
| FR-79-17 | "Learn it myself" chooses the first goal of the dream and a date 30 days from today by default; both can be changed. The limit of two stays (BR-62), with the reason in words. |
| FR-79-18 | Removing an item or a cover still asks about the record a cover created (as today). |

### 6.5 WP5 Snapshot

| ID | Requirement |
|---|---|
| FR-79-19 | The snapshot button reads "Save a snapshot to compare later", is outlined, and sits at the end of the page with the line "Your items are saved as you add them. A snapshot keeps today's list so you can see what changed later." (D-79-4). |
| FR-79-20 | The 12-week retake reminder and "What changed since" stay, worded as snapshots. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-79-01 | One solid button on the page (Add); every other action is outlined or text. |
| NFR-79-02 | Works at 390 px wide: the quick-add row wraps without hiding Add. |
| NFR-79-03 | Keyboard: Enter adds; the dialog traps focus and returns it to the row's pencil. |
| NFR-79-04 | Status in words: "No example yet", "Needs a plan", "Covered: …". Colour only as a second signal. |
| NFR-79-05 | Every new string has a Khmer draft, listed for review. |
| NFR-79-06 | No existing item, cover, snapshot or goal gap changes value because of this release. |
| NFR-79-07 | Frontend and backend coverage minimums are met; SonarCloud passes on new code. |

## 8. User Acceptance Criteria

| ID | Given / When / Then |
|---|---|
| AC-79-01 | Given an empty profile, when I type "Explaining ideas clearly" and press Enter, then it is listed under What I bring, marked "No example yet", and the box is empty and focused. |
| AC-79-02 | When I switch to Gap and add "Public speaking", then it is listed under What I lack with "Cover it". |
| AC-79-03 | When I choose Cover it → Ask someone to help, type "Dara" and Save, then the gap shows "Covered: Ask someone to help" and Dara is on the Partners page. |
| AC-79-04 | When I open Edit, add an example and untick "Matters a lot", then the item moves to Recorded only and "No example yet" is gone. |
| AC-79-05 | Given one strength and one covered gap, both with examples, then the summary reads "Complete". |
| AC-79-06 | The page shows no toggle; "Gaps by goal" is folded below with its count and opens in place. |
| AC-79-07 | The page has exactly one solid button. |
| AC-79-08 | An item saved before V79 with an example and "Matters some" shows the same text, example and "off" tick. |

## 9. Project Timeline and Deliverables

### Project Timeline

| Phase | Work | Result |
|---|---|---|
| 1 Decide | D-79-1 to D-79-4 | Answered 21 Dec 2026 |
| 2 Rules and data | WP1: FR-79-01 to FR-79-04, migration | Built 21 Dec 2026: migration V160, `missingExamples` |
| 3 Page | WP2 to WP5: FR-79-05 to FR-79-20 | Built 21 Dec 2026 |
| 4 Verify | Tests, Khmer drafts, task test, UAT | Automated tests and Khmer drafts done (`docs/km-review-v79.csv`); UAT and the Khmer review are the product owner's |

## 10. Risks and Mitigation Strategies

### Risk Mitigation Plan

| Risk | Mitigation |
|---|---|
| Fewer items get an example | "No example yet" on the row, the count in the summary, and completeness requires it |
| Everything is marked "matters a lot" | The tick is one click in Edit; Recorded only explains what it means |
| People miss "Gaps by goal" when folded | The folded header shows its count and one line of what it holds |
| The connector or Plan checklist relied on required evidence | Both read the same profile; tests cover a profile with and without examples |

## 11. Project Team

### Stakeholders

| Role | Responsibility |
|---|---|
| Product owner | Decisions, UAT and sign-off |
| Engineering (Claude Code) | Build, tests, documentation |
| Khmer reviewer | New strings in `docs/km-review-v79.csv` |

### Open questions

- Should a later BRD merge "Gaps by goal" into the same list as gaps for the dream (one data model)?

## 12. Project Sign Off Sheet

### Signatories

| Name | Role | Signature | Date |
|---|---|---|---|
| | Product owner | | |
| | Engineering | | |
