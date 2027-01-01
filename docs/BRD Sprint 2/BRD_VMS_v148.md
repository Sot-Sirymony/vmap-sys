# Business Requirements Document

> **Document note:** BRD **V148.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v147.md](BRD_VMS_v147.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request: "write the next BRD version to improve the MCP so it works with the full
> functionality, with the feature Build my plan in my current system, and can adjust the details of create, read,
> update and delete".
>
> **Changes to earlier rules:** the connector can now reach the Build my plan draft. It still never calls the app's AI.
> No rule of the app itself changes.
>
> **Document ID:** BRD_VMS_v148 · **Status:** built (phases 1 to 4), UAT pending: [UAT_V148.md](../UAT_V148.md) ·
> **Date:** 1 Jan 2027

---

## 1. Executive Summary

After V147 Claude can read and change saved plan items and run a whole Streamline review. It still cannot work on a
plan **before it is saved**: Build my plan keeps a draft that only the app's page can open. A set of one-press actions
(split a task, turn an obstacle into a step, ask a person for help) is also app only. V148 closes these gaps.

- **Business Objective:** a person can build a plan with Claude in Build my plan, item by item, check it, add it to the
  plan and take it back, and do the plan's one-press actions by conversation.
- **Project Scope:** the MCP connector in the backend. The in-app assistant uses the same tools, so it gains them too.
- **Guarantee:** the same services, ownership checks, permissions and business rules as the app. No database change, no
  new tool name, no new permission.
- **Key Stakeholders:** product owner, people who connect Claude, developer.

## 2. Project Background

### 2.1 What is missing today

| Area | Missing |
|---|---|
| Build my plan draft | Nothing can be read, added, changed or removed |
| Build my plan actions | Rule check, date proposal, weekly load, add to plan, undo the last add, hours a week |
| Task, step, obstacle | Split a task, make a "find help" step, drop an expectation, reorder vision areas |
| Getting help | Ask a person for help, record the answer, link a helper to a partner, take back "sent" |
| Strengths & gaps | Cover a gap, top gaps, next action, move to inner blockers, practice habit, "about work" |
| Archive and reports | Restore a setback, criticism, character or relationship entry; report series and sections |

### 2.2 Build my plan by conversation

```text
Dream → draft goals → draft steps → draft tasks, helpers, risks → check → dates → Add to my plan → (undo, 7 days)
```

The draft is not the plan: nothing in it counts until it is added. Claude does the thinking in the conversation.

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-148-1 | A plan can be built without opening the page | Draft item types with create, read, update, delete | goals, steps, tasks, risks, helpers |
| BO-148-2 | Nothing is lost that the person typed in the app | Draft fields Claude does not see that survive its edit | all |
| BO-148-3 | The app's one-press plan actions are reachable | Actions in 2.1 | all |

## 4. Project Scope

### 4.1 In scope

1. **Phase 1:** the Build my plan draft: create, read, update, delete, keep and discard.
2. **Phase 2:** check, dates, load, add to plan, undo, hours a week, and a guided conversation.
3. **Phase 3:** shaping the plan and getting help.
4. **Phase 4:** strengths actions, restore and report gaps, documents and tests.

### 4.2 Out of scope (kept out by earlier decisions)

| What | Rule |
|---|---|
| Money for a dream, step costs, payments, early warnings, and the draft's estimated cost | BR-134-2 |
| Comments on dreams, goals and steps | D-138-1 |
| My situation, resume files and the comparison with a dream | BRD 134, out of scope list |
| The app's own AI suggestions, draft review and fixes | V74: VMS never calls Anthropic for the connector |
| Settings, account, admin, coach pages, permanent delete | BR-73-02 |

Also not in V148: keeping a Khmer verse translation (it needs the app's own source check) and linking a journal entry
to a task.

## 5. Assumptions and Constraints

- The number of tools stays 59. New reach goes into kinds and actions of `describe_kinds`.
- The full `describe_kinds` answer stays under 8 KB.
- One tool call is one transaction: a refused write changes nothing.
- Actions are not undone by `undo_change`; each says how to take it back.

## 6. Functional Requirements

### 6.1 Phase 1: the draft

| ID | Requirement |
|---|---|
| FR-148-01 | New kind `plan_draft`, one per dream (its id is the dream's code). `list_records` gives the drafts in progress; `get_record` gives the draft with each item's `key`. |
| FR-148-02 | Actions `add_goal`, `add_step`, `add_task`, `add_risk`, `add_helper` add one or several items (up to 25). The first item added to a dream with no draft creates the draft. |
| FR-148-03 | A saved goal or step of the dream can be put in the draft (`existing` code), so that new work goes under it. |
| FR-148-04 | `update_item` changes only the fields sent of one item; `""` clears an optional value. |
| FR-148-05 | `remove_item` takes an item and what is under it out of the draft. A saved goal or step stays in the plan. |
| FR-148-06 | A field Claude does not know is refused by name and nothing is saved. Fields of the draft that Claude does not see are kept as they are. |
| FR-148-07 | `set_stage`, `keep` (90 more days) and `discard`. Discard needs `confirm` true and cannot be undone, as in the app. |

### 6.2 Phase 2: check, add, undo

| ID | Requirement |
|---|---|
| FR-148-08 | `check` runs the app's rules R-01 to R-08 and answers each problem and what Add would create. No AI. |
| FR-148-09 | Views `dates`, `dates_fix`, `dates_spread` and `dates_more_time` propose dates; `fill_dates` writes them into the draft. The dream's own date is never changed. |
| FR-148-10 | View `load` answers the hours per week of the draft and the saved plan. |
| FR-148-11 | `add_to_plan` saves the draft through the app's services. A MUST problem stops it; a SHOULD problem needs the person's choice, named in `keep`. |
| FR-148-12 | View `last_add` and action `undo_last_add` (7 days, as in the app). |
| FR-148-13 | New kind `plan_capacity`: read and change the hours a week and the working days. |
| FR-148-14 | New prompt `build_my_plan`, and the connector's instructions name Build my plan. |

### 6.3 Phase 3: shape the plan, get help

| ID | Requirement |
|---|---|
| FR-148-15 | Task: `split` into 2 to 5 tasks, keeping or replacing the original. |
| FR-148-16 | Step and obstacle: `find_help_step` makes the "find help" step, with an optional partner. |
| FR-148-17 | Obstacle: `release_expectation`, `ask_for_help`, `record_answer` and `undo_answer`. |
| FR-148-18 | Helper: `link_partner`. Message: `undo_sent`. |
| FR-148-19 | `reorder` with parent `vision_areas` puts the vision areas in order. |

### 6.4 Phase 4: strengths, restore, reports

| ID | Requirement |
|---|---|
| FR-148-20 | Self-assessment item: `cover`, `remove_cover`, `set_top_gap`, `set_next_action`, `move_to_inner_blocker`. |
| FR-148-21 | Inner blocker: `make_habit`. Strengths profile: `set_about_work`. |
| FR-148-22 | Setback, criticism, character and relationship entries can be restored with `restore_item`. |
| FR-148-23 | Saved report: `set_sections` and `move_series`. Verse: `remove_translation`. |
| FR-148-24 | The help page's list of what Claude cannot reach names money, comments and My situation, with the reason. |

### 6.5 Business Rules

| ID | Rule |
|---|---|
| BR-148-01 | The connector never does what the app refuses. Draft limits (15 goals, 25 steps a goal, 40 tasks a step, 10 risks, 10 helpers), rules and ownership stay in the services. |
| BR-148-02 | No amount of money leaves or enters through the connector. |
| BR-148-03 | Claude asks before each change, and before `add_to_plan` shows what will be created. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-148-01 | 59 tools; the full `describe_kinds` answer under 8 KB. |
| NFR-148-02 | No Flyway migration and no change to the REST API. |
| NFR-148-03 | Another person's dream, draft, item or code answers "not found". |
| NFR-148-04 | Earlier calls keep working. |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-148-01 | A draft with a goal, a step and a task is created, read, changed and reduced using only the connector. |
| AC-148-02 | A cost typed in the app is still there after Claude edits the step, and is not in any answer. |
| AC-148-03 | An unknown field in a draft item is refused by name and the draft is unchanged. |
| AC-148-04 | `check` names a task with no owner; `add_to_plan` refuses it, succeeds when fixed, and `undo_last_add` takes it back. |
| AC-148-05 | A second person cannot read or change the draft. |
| AC-148-06 | A task is split, an obstacle becomes a step, and a request for help is answered, through the connector. |
| AC-148-07 | A gap is covered and an archived setback is restored. |

## 9. Timeline

| Phase | Work | Proof |
|---|---|---|
| 1 | Draft create, read, update, delete | AC-148-01 to 03 |
| 2 | Check, dates, add, undo, prompt | AC-148-04, 05 |
| 3 | Shape the plan, get help | AC-148-06 |
| 4 | Strengths, restore, reports, documents, baselines | AC-148-07, full test suite |

## 10. Risks

| Risk | Answer |
|---|---|
| The page and Claude change the same draft at once | The last save wins, as with two open pages; Claude reads the draft before it changes it |
| A discarded draft is gone | `confirm` is needed and Claude asks first. The answer does not repeat the draft: it holds values Claude may not see |
| More actions make `describe_kinds` long | A kind with many actions gives their number in the full list |

## 11. Decisions

| ID | Question | Choice |
|---|---|---|
| D-148-1 | New tools for Build my plan, or kinds and actions? | Kinds and actions: nothing new to approve |
| D-148-2 | Let Claude send a whole draft, or one item at a time? | Items: a whole draft would overwrite what Claude does not see |
| D-148-3 | Are items Claude adds "suggested" (to be approved) or the person's own? | The person's own: Claude asks before each change |

## 12. Open questions for the product owner

| ID | Question | Built as |
|---|---|---|
| Q-148-1 | Should Claude see and change money and step costs? It needs BR-134-2 changed. | Out |
| Q-148-2 | Should Claude see and write your comments? It needs D-138-1 changed. | Out |
| Q-148-3 | Should Claude read and edit My situation? | Out |
