# Business Requirements Document

> **Document note:** BRD **V149.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v148.md](BRD_VMS_v148.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request: "write the next BRD version to improve the MCP so it works with the full
> functionality, with the feature Build my plan in my current system, and can adjust the details of create, read,
> update and delete".
>
> **Changes to earlier rules:** the connector can now reach the Build my plan draft. It still never calls the app's AI.
> BRD 148 left editing the draft out of the connector (its section 4.3); this version brings it in, as the product
> owner asked. No rule of the app itself changes.
>
> **Document ID:** BRD_VMS_v149 · **Status:** built (phases 1 to 4), UAT pending: [UAT_V149.md](../UAT_V149.md) ·
> **Date:** 1 Jan 2027

---

## 1. Executive Summary

After V148 Claude can read and change saved plan items, finish the Plan checklist and run a whole Streamline review. It still cannot work on a
plan **before it is saved**: Build my plan keeps a draft that only the app's page can open. A set of one-press actions
(split a task, turn an obstacle into a step, ask a person for help) is also app only. V149 closes these gaps.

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
| Inner blockers | Make a practice habit (gap actions and "about work" came with V148) |
| Archive and reports | Restore a setback, criticism, character or relationship entry; report series and sections |

### 2.2 Build my plan by conversation

```text
Dream → draft goals → draft steps → draft tasks, helpers, risks → check → dates → Add to my plan → (undo, 7 days)
```

The draft is not the plan: nothing in it counts until it is added. Claude does the thinking in the conversation.

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-149-1 | A plan can be built without opening the page | Draft item types with create, read, update, delete | goals, steps, tasks, risks, helpers |
| BO-149-2 | Nothing is lost that the person typed in the app | Draft fields Claude does not see that survive its edit | all |
| BO-149-3 | The app's one-press plan actions are reachable | Actions in 2.1 | all |

## 4. Project Scope

### 4.1 In scope

1. **Phase 1:** the Build my plan draft: create, read, update, delete, keep and discard.
2. **Phase 2:** check, dates, load, add to plan, undo, hours a week, and a guided conversation.
3. **Phase 3:** shaping the plan and getting help.
4. **Phase 4:** habit, restore and report gaps, documents and tests.

### 4.2 Out of scope (kept out by earlier decisions)

| What | Rule |
|---|---|
| Money for a dream, step costs, payments, early warnings, and the draft's estimated cost | BR-134-2 |
| Comments on dreams, goals and steps | D-138-1 |
| My situation, resume files and the comparison with a dream | BRD 134, out of scope list |
| The app's own AI suggestions, draft review and fixes | V74: VMS never calls Anthropic for the connector |
| Settings, account, admin, coach pages, permanent delete | BR-73-02 |

Also not in V149: keeping a Khmer verse translation (it needs the app's own source check) and linking a journal entry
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
| FR-149-01 | New kind `plan_draft`, one per dream (its id is the dream's code). `list_records` gives the drafts in progress; `get_record` gives the draft with each item's `key`. |
| FR-149-02 | Actions `add_goal`, `add_step`, `add_task`, `add_risk`, `add_helper` add one or several items (up to 25). The first item added to a dream with no draft creates the draft. |
| FR-149-03 | A saved goal or step of the dream can be put in the draft (`existing` code), so that new work goes under it. |
| FR-149-04 | `update_item` changes only the fields sent of one item; `""` clears an optional value. |
| FR-149-05 | `remove_item` takes an item and what is under it out of the draft. A saved goal or step stays in the plan. |
| FR-149-06 | A field Claude does not know is refused by name and nothing is saved. Fields of the draft that Claude does not see are kept as they are. |
| FR-149-07 | `set_stage`, `keep` (90 more days) and `discard`. Discard needs `confirm` true and cannot be undone, as in the app. |

### 6.2 Phase 2: check, add, undo

| ID | Requirement |
|---|---|
| FR-149-08 | `check` runs the app's rules R-01 to R-08 and answers each problem and what Add would create. No AI. |
| FR-149-09 | Views `dates`, `dates_fix`, `dates_spread` and `dates_more_time` propose dates; `fill_dates` writes them into the draft. The dream's own date is never changed. |
| FR-149-10 | View `load` answers the hours per week of the draft and the saved plan. |
| FR-149-11 | `add_to_plan` saves the draft through the app's services. A MUST problem stops it; a SHOULD problem needs the person's choice, named in `keep`. |
| FR-149-12 | View `last_add` and action `undo_last_add` (7 days, as in the app). |
| FR-149-13 | New kind `plan_capacity`: read and change the hours a week and the working days. |
| FR-149-14 | New prompt `build_my_plan`, and the connector's instructions name Build my plan. |

### 6.3 Phase 3: shape the plan, get help

| ID | Requirement |
|---|---|
| FR-149-15 | Task: `split` into 2 to 5 tasks, keeping or replacing the original. |
| FR-149-16 | Step and obstacle: `find_help_step` makes the "find help" step, with an optional partner. |
| FR-149-17 | Obstacle: `release_expectation`, `ask_for_help`, `record_answer` and `undo_answer`. |
| FR-149-18 | Helper: `link_partner`. Message: `undo_sent`. |
| FR-149-19 | `reorder` with parent `vision_areas` puts the vision areas in order. |

### 6.4 Phase 4: habit, restore, reports

| ID | Requirement |
|---|---|
| FR-149-20 | Withdrawn: the self-assessment gap actions were built by BRD 148 (FR-148-15 to FR-148-18). |
| FR-149-21 | Inner blocker: `make_habit`. |
| FR-149-22 | Setback, criticism, character and relationship entries can be restored with `restore_item`. |
| FR-149-23 | Saved report: `set_sections` and `move_series`. Verse: `remove_translation`. |
| FR-149-24 | The help page's list of what Claude cannot reach names money, comments and My situation, with the reason. |

### 6.5 Business Rules

| ID | Rule |
|---|---|
| BR-149-01 | The connector never does what the app refuses. Draft limits (15 goals, 25 steps a goal, 40 tasks a step, 10 risks, 10 helpers), rules and ownership stay in the services. |
| BR-149-02 | No amount of money leaves or enters through the connector. |
| BR-149-03 | Claude asks before each change, and before `add_to_plan` shows what will be created. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-149-01 | 59 tools; the full `describe_kinds` answer under 8 KB. |
| NFR-149-02 | No Flyway migration and no change to the REST API. |
| NFR-149-03 | Another person's dream, draft, item or code answers "not found". |
| NFR-149-04 | Earlier calls keep working. |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-149-01 | A draft with a goal, a step and a task is created, read, changed and reduced using only the connector. |
| AC-149-02 | A cost typed in the app is still there after Claude edits the step, and is not in any answer. |
| AC-149-03 | An unknown field in a draft item is refused by name and the draft is unchanged. |
| AC-149-04 | `check` names a task with no owner; `add_to_plan` refuses it, succeeds when fixed, and `undo_last_add` takes it back. |
| AC-149-05 | A second person cannot read or change the draft. |
| AC-149-06 | A task is split, an obstacle becomes a step, and a request for help is answered, through the connector. |
| AC-149-07 | A gap is covered and an archived setback is restored. |

## 9. Timeline

| Phase | Work | Proof |
|---|---|---|
| 1 | Draft create, read, update, delete | AC-149-01 to 03 |
| 2 | Check, dates, add, undo, prompt | AC-149-04, 05 |
| 3 | Shape the plan, get help | AC-149-06 |
| 4 | Habit, restore, reports, documents, baselines | AC-149-07, full test suite |

## 10. Risks

| Risk | Answer |
|---|---|
| The page and Claude change the same draft at once | The last save wins, as with two open pages; Claude reads the draft before it changes it |
| A discarded draft is gone | `confirm` is needed and Claude asks first. The answer does not repeat the draft: it holds values Claude may not see |
| More actions make `describe_kinds` long | A kind with many actions gives their number in the full list |

## 11. Decisions

| ID | Question | Choice |
|---|---|---|
| D-149-1 | New tools for Build my plan, or kinds and actions? | Kinds and actions: nothing new to approve |
| D-149-2 | Let Claude send a whole draft, or one item at a time? | Items: a whole draft would overwrite what Claude does not see |
| D-149-3 | Are items Claude adds "suggested" (to be approved) or the person's own? | The person's own: Claude asks before each change |

## 12. Open questions for the product owner

| ID | Question | Built as |
|---|---|---|
| Q-149-1 | Should Claude see and change money and step costs? It needs BR-134-2 changed. | Out |
| Q-149-2 | Should Claude see and write your comments? It needs D-138-1 changed. | Out |
| Q-149-3 | Should Claude read and edit My situation? | Out |
