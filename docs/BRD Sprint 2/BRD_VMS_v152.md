# Business Requirements Document

> **Document note:** BRD **V152.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v151.md](BRD_VMS_v151.md). Everything there stays in force unless a requirement below changes it.
> V150 (money and My situation through the connector) is a separate piece of work; V152 does not depend on it.
>
> **Source:** the product owner's request: "write the next BRD version to improve the MCP so it works with the full
> functionality, with the feature monthly review in my current system, and can adjust the details of create, read,
> update and delete".
>
> **Changes to earlier rules:** none. No rule of the app changes. The connector still never calls the app's AI.
>
> **Document ID:** BRD_VMS_v152 · **Status:** built (phases 1 to 4), UAT pending: [UAT_V152.md](../UAT_V152.md) ·
> **Date:** 2 Jan 2027

---

## 1. Executive Summary

The app's monthly review is a guided page: it starts from what happened in the month, asks for a decision on each
active dream, shows what is missing and saves the result. Through the connector Claude could save and change a review,
but it could not see what the page starts from, and changing one detail meant sending a whole list again. V152 closes
these gaps.

- **Business Objective:** a person can do, read, correct, remove and bring back a monthly review by conversation.
- **Project Scope:** the MCP connector in the backend. The in-app assistant uses the same tools, so it gains them too.
- **Guarantee:** the same services, ownership checks, permissions and business rules as the app. No database change, no
  change to the REST API, no new tool name and no new permission.
- **Key Stakeholders:** product owner, people who connect Claude, developer.

## 2. Project Background

### 2.1 What is missing today

| Operation | Missing |
|---|---|
| Create | Claude does not see the month's completed, stuck, overdue, waiting and missing items, nor which dreams to decide on. A second review for a month is saved without a word about the first |
| Read | Reviews are not listed by month. A past month's vision check and focus cannot be read |
| Update | One dream decision, one top item or one line cannot be added or removed without sending the whole list or text |
| Delete | An archived review is not listed anywhere, so it is hard to bring back |

### 2.2 Monthly review by conversation

```text
Read the month → decide on each dream → what is missing → top three → save (draft) → correct → finish
```

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-152-1 | The review starts from the plan, as the page does | Parts of the page's data Claude can read | all |
| BO-152-2 | One detail is changed without touching the rest | Detail lists with add and remove | dream decisions, top items, text lines |
| BO-152-3 | A change can be taken back | Edits undone by `undo_change` | all edits of a review |

## 4. Project Scope

### 4.1 In scope

1. **Phase 1:** read the month: a new kind `monthly_review`.
2. **Phase 2:** change single details with `update_review`.
3. **Phase 3:** create, finish, archive and restore.
4. **Phase 4:** the guided conversation, documents and tests.

### 4.2 Out of scope

| What | Reason |
|---|---|
| Permanent delete | BR-73-02: only in the app |
| Money, comments, My situation | Not part of the monthly review |
| A new page or a change to the app's monthly review page | The request is about the MCP |

## 5. Assumptions and Constraints

- The number of tools does not change. New reach is one kind and new fields of `update_review`.
- The full `describe_kinds` answer stays under 8 KB.
- One tool call is one transaction: a refused write changes nothing.

## 6. Functional Requirements

### 6.1 Phase 1: read the month

| ID | Requirement |
|---|---|
| FR-152-01 | New kind `monthly_review`. Its id is any date in the month. It is read only: changes go through `add_review`, `update_review` and `archive_item`. |
| FR-152-02 | `get_record` answers: the month's first and last day; the month's review in full (the unfinished one first, otherwise the latest), or none; the ids of any other reviews of that month. |
| FR-152-03 | It answers the dreams to decide on, as the page does: every active dream and any dream the review already decided on, each with code, status, progress and the decision made. |
| FR-152-04 | It answers what the plan says: completed in the month, stuck, overdue, requests waiting, and what is missing. |
| FR-152-05 | It answers the month's vision check and next month's focus, for a past month too. |
| FR-152-06 | It answers one sentence saying what to do next. |
| FR-152-07 | `list_records` gives one row per monthly review, newest month first, with month, review id, draft and counts; `include_archived` adds the archived ones. |

### 6.2 Phase 2: change one detail

All are fields of `update_review`, so several can be sent at once and one `undo_change` takes them back.

| ID | Requirement |
|---|---|
| FR-152-08 | `set_dream_decisions`: add or change the decision of the dreams named; other dreams keep theirs. A note left out keeps the saved note; `""` clears it. |
| FR-152-09 | `remove_dream_decisions`: take away the decision of the dreams named. |
| FR-152-10 | `add_top_items` and `remove_top_items`, by step or task code; the app's limit of three stays. |
| FR-152-11 | `add_lines` and `remove_lines` on summary, completed, delayed and blocked work, lessons and next actions. A line already there is not added twice. |
| FR-152-12 | A list is not both replaced and changed in one call. Removing something that is not there is refused, and nothing is saved. |
| FR-152-13 | When a change pauses a dream, the answer names it and says that undo does not make it active again. |

### 6.3 Phase 3: create, finish, archive, restore

| ID | Requirement |
|---|---|
| FR-152-14 | `add_review` for a month that already has a monthly review says so and gives that review's id. It still saves, as the app allows. |
| FR-152-15 | A draft is finished with `draft: false`; `archive_item` and `restore_item` with kind `review` remove and bring back a review, and their descriptions name reviews. |

### 6.4 Phase 4: conversation, documents, tests

| ID | Requirement |
|---|---|
| FR-152-16 | The prompt **Monthly review** reads the month first, saves a draft as it goes and finishes only when the person agrees. |
| FR-152-17 | CHANGELOG, API and user guide notes, UAT checklist, tests and the MCP upgrade baseline. |

### 6.5 Business Rules

| ID | Rule |
|---|---|
| BR-152-01 | The connector never does what the app refuses: one draft a month, at most three top items, open work only, dream decisions on monthly reviews only, one decision per dream. |
| BR-152-02 | Pause acts on the dream when the review is finished, once, as in the app. |
| BR-152-03 | Claude asks before each change. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-152-01 | No new tool; the full `describe_kinds` answer under 8 KB. |
| NFR-152-02 | No Flyway migration and no change to the REST API. |
| NFR-152-03 | Another person's review, dream or code answers "not found". |
| NFR-152-04 | Earlier calls keep working. |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-152-01 | The month's answer names an active dream to decide on and a task completed in the month. |
| AC-152-02 | A draft is created; one dream decision, one top item and one line are added and removed; the rest is unchanged. |
| AC-152-03 | `undo_change` puts a detail change back. |
| AC-152-04 | Finishing with Pause pauses the dream and the answer says so. |
| AC-152-05 | An archived review is listed with `include_archived` and restored. |
| AC-152-06 | A second person cannot read or change the review. |

## 9. Timeline

| Phase | Work | Proof |
|---|---|---|
| 1 | Kind `monthly_review` | AC-152-01, 06 |
| 2 | Detail changes | AC-152-02, 03 |
| 3 | Create, finish, archive, restore | AC-152-04, 05 |
| 4 | Prompt, documents, baseline | Full backend test suite |

## 10. Risks

| Risk | Answer |
|---|---|
| The page and Claude change the same review at once | The last save wins, as with two open pages; Claude reads the month before it changes it |
| A dream paused by mistake | The answer says it was paused and how to make it active again |
| V150 changes the same connector files | Whichever merges second merges `main` first and rebuilds the baseline |

## 11. Decisions

| ID | Question | Choice |
|---|---|---|
| D-152-1 | New tools, or a kind and new fields? | A kind and fields: nothing new to approve |
| D-152-2 | Detail changes as actions, or as fields of `update_review`? | Fields: they are then undone like any edit |
| D-152-3 | Refuse a second review of a month? | No: the app allows it. Claude is told about the first one |
