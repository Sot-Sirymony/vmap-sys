# Business Requirements Document

> **Document note:** BRD **V153.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v149.md](BRD_VMS_v149.md). Everything there stays in force unless a requirement below changes it.
> V150 (My situation, money and gap actions) and V152 (monthly review) are separate pieces of work; this version does
> not depend on them. V151 (obstacles) was built alongside it.
>
> **Source:** the product owner's request: "write the next BRD version to improve the MCP so it works with the full
> functionality, with the feature Weekly review in my current system, and can adjust the CRUD operation detail".
>
> **Changes to earlier rules:** none. No rule of the app itself changes.
>
> **Document ID:** BRD_VMS_v153 · **Status:** built (phases 1 to 3), UAT pending: [UAT_V153.md](../UAT_V153.md) ·
> **Date:** 1 Jan 2027

---

## 1. Executive Summary

The app's **guided Weekly review** starts from the plan: what moved this week, what is stuck or late, who has not
answered and what was planned last week. Through the connector Claude can only save a review as free text fields. It
cannot see any of that, does not know that the week already has an unfinished review (so it can start a second one),
and has to copy the lines of finished work by hand. V153 brings the guided review to the connector.

- **Business Objective:** a person can do the whole Weekly review by conversation, and get the same review as on the
  Reviews page.
- **Project Scope:** the MCP connector in the backend. The in-app Assistant uses the same tools, so it gains this too.
- **Guarantee:** the same services, ownership checks and business rules as the app. No database change, no new tool
  name, no new permission, no REST API change.
- **Key Stakeholders:** product owner, people who connect Claude, developer.

## 2. Project Background

### 2.1 The Weekly review in the app and through the connector today

| Part of the guided review | App | Connector before V153 |
|---|---|---|
| What moved (finished this week, tick or untick) | Yes | No list of the week's finished work |
| What is stuck, late, waiting for a reply | Yes | Only separate, partial lists |
| What you planned last week | Yes | No |
| Continue an unfinished review of the week | Yes | No: a second review could be made |
| What I learned, next actions, top 3, checkup, verse, focus | Yes | Yes (`add_review`, `update_review`) |
| Make a task from a next action | Yes | Yes (`follow_up`) |
| Inner blocker check-ins | Yes | Yes (`inner_checkin`) |
| Plan tasks for next week | Yes | Yes (`week_plan`) |
| Archive and restore | Yes | Yes (`archive_item`, `restore_item`) |

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-153-1 | Claude reads the week as the app shows it | Parts of section 2.1 readable in one call | all |
| BO-153-2 | A review saved by Claude reads like one saved on the page | Text fields filled from the plan the same way | completed, blocked, delayed |
| BO-153-3 | One unfinished review for each week | Second draft created through `save` | none |

## 4. Project Scope

### 4.1 In scope

1. **Phase 1:** read: the weekly reviews by week, and one week's guided view.
2. **Phase 2:** create and change: save, continue and finish a week's review; adjust each part; undo.
3. **Phase 3:** delete and restore, the prompt and guidance, documents and tests.

### 4.2 CRUD detail

| Operation | What | How |
|---|---|---|
| Create | A week's review, unfinished or finished | `run_action` kind `weekly_review` action `save` |
| Create | A task from a next action | `add_record` kind `follow_up`, source `REVIEW` |
| Create | Inner blocker answers | `run_action` kind `inner_checkin` action `answer` |
| Read | Every week's review | `list_records` kind `weekly_review` |
| Read | One week: plan facts, last week, saved answers | `get_record` kind `weekly_review` |
| Update | Any part of the week's review; only what is sent changes | action `save` |
| Update | Any field of any review by id | `update_review` |
| Delete | Archive, restore | `archive_item`, `restore_item` with kind `review` and its id |
| Undo | A save made through Claude, for 7 days | `undo_change` |

### 4.3 Out of scope

| What | Why |
|---|---|
| Permanent delete of a review | BR-73-02 |
| The app's own AI weekly draft | V74: VMS never calls Anthropic for the connector |
| The gratitude line of the review page | Private reflection: it has its own kind, behind its own permission |
| Monthly guided review | Not asked for; `add_review` and `update_review` still serve it |

## 5. Assumptions and Constraints

- The number of tools stays the same. New reach goes into one kind of `describe_kinds`.
- The full `describe_kinds` answer stays under 8 KB.
- One tool call is one transaction: a refused write changes nothing.
- The week starts on Monday, in the person's own time zone.

## 6. Functional Requirements

### 6.1 Phase 1: read

| ID | Requirement |
|---|---|
| FR-153-01 | New kind `weekly_review`. Its id is any date in the week. |
| FR-153-02 | `list_records` gives the weekly reviews, newest week first: week, review id, unfinished or not, top 3 and next week's focus. `include_archived` adds archived ones. |
| FR-153-03 | `get_record` gives the week: finished work, stuck work with its reason and next step, late work, requests waiting, last week's finished review, and the week's saved review (the unfinished one first). |
| FR-153-04 | It also says whether the top verse and next week's focus are open (from Sunday), the inner blockers to ask about, and which parts are still empty. |

### 6.2 Phase 2: create and update

| ID | Requirement |
|---|---|
| FR-153-05 | `save` continues the week's unfinished review, or else changes its latest finished one, or else creates one. A new review is unfinished unless `finish` is true. |
| FR-153-06 | While a review is new or unfinished, finished, stuck and late work are written from the plan, one line each with its code, as the page does. |
| FR-153-07 | `moved` chooses which finished items count. A new review takes all of them; later saves keep the choice. |
| FR-153-08 | `extra_moved` and `in_the_way` are the person's own lines beside the plan's lines. Lines saved earlier that are not sent again are kept. |
| FR-153-09 | Every other part changes only when sent; `""` clears a text and `[]` clears the top 3. |
| FR-153-10 | A finished review keeps what it said about stuck and late work; `finish: false` makes it unfinished again. |
| FR-153-11 | A change is recorded and can be undone with `undo_change` (a new review is archived). |

### 6.3 Phase 3: guidance, documents

| ID | Requirement |
|---|---|
| FR-153-12 | The prompt `weekly_review` walks the five parts of the guided review with this kind. |
| FR-153-13 | `add_review` says that a week's review is made with the `weekly_review` kind. The review questions resource lists the five parts. |
| FR-153-14 | User guide, API notes, changelog, UAT list and upgrade baselines are updated. |

### 6.4 Business Rules

| ID | Rule |
|---|---|
| BR-153-01 | The app's review rules stay in the services: one unfinished weekly review a week, the diligence checkup all ten or none, top 3 at most, verse and focus from Sunday. |
| BR-153-02 | Only the person's own plan and reviews are read or changed. |
| BR-153-03 | Claude shows what it will save and asks first. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-153-01 | No new tool name; the full `describe_kinds` answer under 8 KB. |
| NFR-153-02 | No Flyway migration and no change to the REST API. |
| NFR-153-03 | Reading needs `plan.read`; saving needs `plan.write`. |
| NFR-153-04 | Earlier calls keep working. |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-153-01 | A week with a finished task, a blocked task and a late task is read in one call. |
| AC-153-02 | `save` makes an unfinished review with those lines; a second `save` changes the same review and keeps what was not sent. |
| AC-153-03 | `finish` makes it a finished review, which the REST API and the Reviews page show. |
| AC-153-04 | An unknown field name or a fourth top item is refused and nothing changes. |
| AC-153-05 | `undo_change` takes a change back. |
| AC-153-06 | A second person reads and changes only their own week. |
| AC-153-07 | A connection without `plan.write` can read the week but not save it. |

## 9. Timeline

| Phase | Work | Proof |
|---|---|---|
| 1 | Read the week | AC-153-01, 06 |
| 2 | Save, continue, finish, undo | AC-153-02 to 05, 07 |
| 3 | Prompt, guidance, documents, baselines | full test suite |

## 10. Risks

| Risk | Answer |
|---|---|
| The page and Claude change the same review at once | The last save wins, as with two open pages; Claude reads the week before it saves |
| The plan changes between read and save | An unfinished review takes the plan as it is at the save, as the page does |

## 11. Decisions

| ID | Question | Choice |
|---|---|---|
| D-153-1 | A new tool, or a kind and an action? | A kind and an action: nothing new to approve |
| D-153-2 | Let Claude write the text lines, or the server? | The server, so a review reads the same from both places |
| D-153-3 | A new review is unfinished or finished by default? | Unfinished: the person says when it is done |
