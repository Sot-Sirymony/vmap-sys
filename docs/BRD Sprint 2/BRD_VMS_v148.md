# Business Requirements Document

> **Document note:** BRD **V148.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v147.md](BRD_VMS_v147.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request of 1 Jan 2027: write the next BRD to improve the MCP connector so it works with the
> full functionality, with the **Plan checklist** feature, and can adjust the details of create, read, update and delete.
>
> **Changes to earlier rules:** "Nothing needed for now" can be undone through Claude (BRD 73 made it an action only); a
> milestone can be changed through Claude (BRD 147 left this out because the app has no such edit). No rule of the app changes.
>
> **Checked against** `main` at `e263ef1` by reading the connector (`service/connector/mcp`), the Plan checklist page, its
> services and BRD 54, 79 and 134. The live connector answered `describe_kinds` only; no plan data was read or changed.
>
> **Document ID:** BRD_VMS_v148 · **Status:** built (phases 1 to 4), UAT pending: [UAT_V148.md](../UAT_V148.md) ·
> **Date:** 1 Jan 2027

---

## 1. Executive Summary

The **Plan checklist** says what one dream's plan has and what it still needs. Claude can read it, but not work with it: it is
not told how to finish a row, one row can never be finished through Claude, and some changes cannot be taken back. V148 lets a
person go from "what does my plan still need?" to "Core plan ready" by talking to Claude.

- **Business Objective:** every row of the checklist can be read, finished, corrected and undone in conversation.
- **Project Scope:** the MCP connector in the backend. The in-app assistant uses the same tools, so it gains them too.
- **Guarantee:** the same services, ownership checks, permissions and rules as the app. No database change, no change to the
  REST API, no new tool name, no new permission.
- **Key Stakeholders:** product owner, people who connect Claude, developer.

## 2. Project Background

### 2.1 What works today and what is missing

| Area | Today | Missing (V148) |
|---|---|---|
| List of dreams | Core count by title | The dream's code, its next row, and the dream that needs work first |
| One checklist | Eight rows with a sentence | How to finish each row, which one is next, and all missing items (the app's list stops at 10) |
| Strengths and gaps row | Items can be added | **A gap cannot be covered, so this row can never be finished through Claude** |
| Nothing needed for now | Two actions | No undo; taking back a row that was not marked, or a wrong row name, **reports success and does nothing** |
| Milestones | Add, archive | Change; list archived ones; **`restore_item` does not find an archived milestone** |
| Goals reached | Listed | Whether each one is a milestone already |
| Early warnings | App only | Read, hide and show again, except those about money |
| Build my plan draft | App only | That there is one, and until when it is kept |
| Core plan ready | `plan_ready` | The first open task to put on Today |
| Plan PDF | App only | A download link |

### 2.2 The checklist

```text
Core plan:         Dream statement → Goals → Steps → Dates        → "Core plan ready"
Make it stronger:  Strengths and gaps · Inner blockers · Resources needed · People
```

A row is done only by what is true about the plan, never by ticking (BR-54-04).

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-148-1 | Claude knows what to do next | Open rows that name the tool that finishes them | 8 of 8 |
| BO-148-2 | Every row can be finished through Claude | Rows | 8 of 8 (today 7) |
| BO-148-3 | No false success | Checklist changes that do nothing but report success | 0 |
| BO-148-4 | Changes can be taken back | "Nothing needed" and milestone changes with `undo_change` | all |

## 4. Project Scope

### 4.1 In scope

1. **Phase 1: read the whole checklist.**
2. **Phase 2: create, change, archive, restore and undo what belongs to the checklist itself.**
3. **Phase 3: finish the Strengths row, and early warnings.**
4. **Phase 4: plan PDF, a guided conversation, documents and tests.**

### 4.2 Feature checklist (create, read, update, delete)

"Delete" always archives (BR-12). **New** marks what V148 adds.

| Feature | Create | Read | Update | Archive and restore | Undo | Phase |
|---|---|---|---|---|---|---|
| Checklist of all dreams | – | **New:** code, next row, order | – | – | – | 1 ☑ |
| Checklist of one dream | – | **New:** next, how, all missing items, draft, first task | – | – | – | 1 ☑ |
| Nothing needed for now | Yes | Yes | **New:** the choice and its note | **New:** take back, checked | **New** | 2 ☑ |
| Milestone | Yes | **New:** archived ones too | **New** | **New:** restore works | **New:** for changes | 2 ☑ |
| Goal reached → milestone | Yes | **New:** already a milestone or not | – | – | Yes | 2 ☑ |
| Strength or gap | Yes | Yes | Yes | Yes | Yes | – |
| Way to cover a gap | **New** | Yes | **New:** remove, then choose another | **New:** the linked record too, if asked | By `remove_cover` | 3 ☑ |
| Top gap and its next action | **New** | Yes | **New** | – | By the same action | 3 ☑ |
| About work or study | – | Yes | **New** | – | By the same action | 3 ☑ |
| Early warning | – | **New** | **New:** hide, show again | – | By the other action | 3 ☑ |
| Plan PDF | – | **New:** download link | – | – | – | 4 ☑ |

### 4.3 Out of scope

- Amounts, costs and money, and **My situation** (BR-134-2, BRD 134 section 4): warnings about them stay in the app.
- Editing a Build my plan draft through Claude. Claude adds to the plan itself.
- Permanent delete, new screens, new permissions, database changes, an edit button for milestones in the app.

## 5. Assumptions and Constraints

- The number of tools stays 59. New reach goes into kinds and existing tools.
- The full `describe_kinds` answer stays under 8 KB (NFR-74-01).
- One tool call is one transaction: a refused change saves nothing.
- Actions are not undone by `undo_change`; each says how to take it back.

## 6. Functional Requirements

### 6.1 Phase 1: read the whole checklist

| ID | Requirement |
|---|---|
| FR-148-01 | `list_records` of kind `plan_status` and `get_insight` view `plan_status` answer each active dream with its code, core count, whether it is ready and its next open core row. Dreams that still need work come first, the one changed last on top. |
| FR-148-02 | `get_record` of kind `plan_status` answers the dream's code and title, the counts and the eight rows with state, sentence and numbers. |
| FR-148-03 | Every open row says **how** to finish it, naming the tool and its fields. `next` is the first open core row, in the order of 2.2. |
| FR-148-04 | Steps and Dates name up to 50 missing goals or steps with their codes, and say how many more there are. The app keeps 10. |
| FR-148-05 | Strengths and gaps names each important gap without a way to cover it and each important item without a real example. Inner blockers gives a count only, never the text (BR-35-2). |
| FR-148-06 | An unfinished Build my plan draft is mentioned with its number of new items and the day it is kept until, never its content. |
| FR-148-07 | When the core plan is ready, the first open task is named, by the app's own order (FR-71-06), for `add_to_today`. |

### 6.2 Phase 2: change and take back

| ID | Requirement |
|---|---|
| FR-148-08 | `update_record` of kind `plan_status` sets `resources_nothing_needed`, `resources_note`, `people_nothing_needed` and `people_note`. Only the fields sent change. |
| FR-148-09 | `undo_change` takes such a change back for 7 days, the note included. |
| FR-148-10 | "Nothing needed" on a row that is already done by an obstacle or a partner is refused, with the reason. So is a note without the choice. |
| FR-148-11 | The actions `nothing_needed` and `clear_nothing_needed` stay. A row other than RESOURCES or PEOPLE, and clearing a row that was not marked, are refused. |
| FR-148-12 | A milestone's title, day and note can be changed with `update_record` and undone. An archived one must be restored first. |
| FR-148-13 | `include_archived` lists archived milestones, and `restore_item` brings one back. |
| FR-148-14 | Each goal reached says whether a milestone with its title exists, so Claude can offer the rest. |

### 6.3 Phase 3: strengths, gaps and early warnings

| ID | Requirement |
|---|---|
| FR-148-15 | Kind `self_assessment`: action `cover` with `method` PARTNER, DELEGATE, RESOURCE, LEARN or ACCEPT and what that method needs. Partners, helpers and goals are named by code or id. |
| FR-148-16 | `remove_cover` takes the way back. `archive_linked` also archives the record the cover made, and needs the archive permission. |
| FR-148-17 | `set_top_gap` (at most three for each dream) and `set_next_action` (a step or task of the dream, or a new step with goal, title and date). |
| FR-148-18 | `move_to_inner_blocker` for a weakness from the 2-minute check. It archives the item, so it needs the archive permission. |
| FR-148-19 | View `helper_matches`: the person's own partners and helpers that fit a gap. |
| FR-148-20 | Kind `strengths`: action `set_about_work`. |
| FR-148-21 | Kind `plan_status`: view `warnings` with the early warnings HOURS, TOP_GAP and NO_HELPER, each with its items and how to act, and the actions `hide_warning` and `show_warning`. |
| FR-148-22 | Warnings about money, costs and My situation are not read, hidden or hinted at. The answer always says that those are shown only in the app. |

### 6.4 Phase 4: file and guidance

| ID | Requirement |
|---|---|
| FR-148-23 | `export_file` with `what` = `plan` and `dream` answers a one-time link to the same plan PDF as the app. |
| FR-148-24 | A new prompt, "Finish my plan checklist", goes row by row and asks before each change. |
| FR-148-25 | The connector's instructions tell Claude about the checklist, `next` and `how`. |

### 6.5 Business Rules

| ID | Rule |
|---|---|
| BR-148-01 | The connector never does what the app refuses. Limits, required answers and ownership stay in the services. |
| BR-148-02 | Claude never ticks a row. It changes the plan, and the checklist follows. |
| BR-148-03 | No amount, cost or money figure, and no sign that there is one, leaves through the checklist. |
| BR-148-04 | What archives a record needs the archive permission, also inside an action. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-148-01 | 59 tools; the full `describe_kinds` answer under 8 KB. |
| NFR-148-02 | No Flyway migration and no change to the REST API. |
| NFR-148-03 | Another person's dream, milestone or gap answers "not found". |
| NFR-148-04 | Earlier calls keep working, and the fields they answered with keep their top-level names. |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-148-01 | A new dream's checklist names Dream statement as `next`; following `how` row by row through Claude ends with `plan_ready` true and a first task. |
| AC-148-02 | With 12 steps without a date, all 12 are named with their codes. |
| AC-148-03 | "Nothing needed" set with `update_record` is undone, and a changed note goes back to the old one. |
| AC-148-04 | Row STEPS, clearing an unmarked row, a note without the choice, and "nothing needed" on a done row are refused. |
| AC-148-05 | A milestone is changed, undone, archived, listed as archived and restored. |
| AC-148-06 | A strength and a covered gap, both with an example, make the Strengths row done through Claude only. |
| AC-148-07 | Without the archive permission, `archive_linked` and `move_to_inner_blocker` are refused and nothing changes. |
| AC-148-08 | A NO_HELPER warning is read, hidden and shown again. With a cost and money saved, no answer holds an amount or a money warning. |
| AC-148-09 | The plan PDF link gives a PDF once. |
| AC-148-10 | A second person cannot read or change any of it. |

## 9. Timeline

| Phase | Work | Proof |
|---|---|---|
| 1 | Read the whole checklist | AC-148-01, 02 |
| 2 | Nothing needed and milestones, with undo | AC-148-03 to 05 |
| 3 | Strengths row and early warnings | AC-148-06 to 08 |
| 4 | Plan PDF, prompt, documents, baselines | AC-148-09, 10, full test suites |

## 10. Risks

| Risk | Answer |
|---|---|
| A money warning leaks through a count or a kind name | The kinds are a fixed list of three; a test saves money and a cost and looks for them (BR-148-03) |
| Covering a gap makes a partner or a step the person did not expect | The action's words say what it makes, Claude asks first, and `remove_cover` takes it back |
| Longer answers | One dream at a time; missing items stop at 50 |
| Undo after the plan went on | Refused when the row has changed since, as for every other change |

## 11. Decisions

| ID | Question | Choice |
|---|---|---|
| D-148-1 | "Nothing needed" as actions or as fields? | Fields, so before, after and undo work as for every record. The actions stay for earlier calls |
| D-148-2 | Milestone edit, though the app has none? | Yes, in the connector: a wrong day should not need archive and add again. A button in the app can come later |
| D-148-3 | Name money warnings without the amount? | No. BR-134-2 keeps money out of the connector, and "money runs short" is a fact about money |
| D-148-4 | Undo of a mark after it was taken back: which day does it show? | Today, the day it was chosen again, as in the app |
