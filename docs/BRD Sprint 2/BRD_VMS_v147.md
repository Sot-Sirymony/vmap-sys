# Business Requirements Document

> **Document note:** BRD **V147.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v146.md](BRD_VMS_v146.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request of 1 Jan 2027: improve the MCP connector so it works with the full
> functionality, including the **Streamline** feature, and can adjust the details of create, read, update and delete.
>
> **Changes to earlier rules:** the connector's Streamline kind (BRD 73 FR-73-19) covers the whole review; Boil it down
> can now be changed through Claude (BRD 82 kept it in the app); a step's backup path can be undone (BRD 74 FR-74-47).
> No rule of the app itself changes.
>
> **Checked against** `main` at `f25f30f` by reading the connector (`service/connector/mcp`), the Streamline services and
> the plan requests and responses. The live connector was not called.
>
> **Document ID:** BRD_VMS_v147 · **Status:** built (phases 1 to 4), UAT pending: [UAT_V147.md](../UAT_V147.md) ·
> **Date:** 1 Jan 2027

---

## 1. Executive Summary

Claude can already use 59 tools on a person's plan. Three things still send the person back to the app: some
**details** can be seen or changed only there, a **mistyped field** is dropped without a word, and only part of a
**Streamline review** can be done in conversation. V147 closes these gaps.

- **Business Objective:** a person can run their plan, and a full Streamline review, by talking to Claude.
- **Project Scope:** the MCP connector in the backend. The in-app assistant uses the same tools, so it gains them too.
- **Guarantee:** the same services, ownership checks, permissions and business rules as the app. No database change, no
  new tool name, no new permission.
- **Key Stakeholders:** product owner, people who connect Claude, developer.

## 2. Project Background

### 2.1 What works today and what is missing

| Area | Today | Missing (V147) |
|---|---|---|
| Arguments | Checked when a field is known | An unknown field is **ignored in silence**: Claude reports a change that never happened |
| Read one item | `get_item` for D-, G-, S-, T-, with some fields | VA-, H-, P- codes; many saved fields; full text of obstacles, messages and reviews |
| Add | Main fields of each item | Letter rank, hours, planned week, moonshot, schedule mode, step details, and more |
| Update | Most fields | Step resources, starts after, kind of gap; task week and rank; goal life area; partner, message and review details |
| Undo | 7 days, for every edit | Fields where "nothing" means "keep" were not put back to empty; backup path |
| Archive and restore | Plan items and most kinds | Restore of a verse, a criticism entry, a contact log entry |
| Streamline: start, answer, cut, restore, target, finish, skip, stop | Works | Warning before the last open item is cut (today it is always confirmed) |
| Streamline: merge, simplify, repeat, same answer for many, a batch and its undo | App only | **Add** |
| Streamline: Boil it down | Read only | **Add** |
| Streamline: suggestions, "Not now", size check before starting | App only | **Add** |

### 2.2 The Streamline review

```text
Boil it down (optional) → 1 Question → 2 Delete → 3 Simplify → 4 Speed up → 5 Automate → result
```

Stages go in order. The app's rules decide when a stage is done. Claude does the thinking in the conversation; the
app's own AI is never called from the connector.

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-147-1 | No change is lost in silence | Unknown fields refused with the allowed names | every tool, batch row and action |
| BO-147-2 | Claude sees what the person saved | Plan kinds read in full | 10 of 10 |
| BO-147-3 | Claude can change what the app's forms change | Form fields of plan items that Claude can set, except those in 4.2 | all |
| BO-147-4 | A whole review without leaving the conversation | Streamline review actions the connector offers | all |
| BO-147-5 | Undo puts back exactly what was there | Edited plan fields restored, empty ones included | all |

## 4. Project Scope

### 4.1 In scope

1. **Phase 1: strict input and full reads.**
2. **Phase 2: full details on add and update, and exact undo.**
3. **Phase 3: the whole Streamline review.**
4. **Phase 4: archive gaps, a guided Streamline conversation, documents and tests.**

### 4.2 Out of scope

- Conflict and criticism fields of an obstacle, a partner's warning signs, and a dream's decision check: they stay in
  the app (BR-72-04, BR-73-04).
- Permanent delete. "Delete" always archives (BR-12).
- Calling the app's own AI from the connector.
- New screens, new permissions, database changes. Editing a milestone in place: the app has no such edit.

## 5. Assumptions and Constraints

- The number of tools stays 59. New reach goes into existing tools and into kinds of `describe_kinds`, so a person does
  not have to approve new tool names.
- The full `describe_kinds` answer stays under 8 KB (NFR-74-01).
- One tool call is one transaction: a refused write changes nothing (NFR-72.1-02).
- Actions are not undone by `undo_change`; each says how to take it back.

## 6. Functional Requirements

### 6.1 Phase 1: strict input and full reads

| ID | Requirement |
|---|---|
| FR-147-01 | A tool call with a field the tool does not know is refused, and nothing is saved. The answer names the field and the fields that are allowed. |
| FR-147-02 | The same holds for the rows of a list (steps, preview changes), for each row of a batch (only that row is refused), for `run_action` inputs and for the `fields` of a Streamline item. |
| FR-147-03 | `get_item` takes VA-, D-, G-, S-, T-, H- and P- codes and answers every field Claude may read, with the parent. |
| FR-147-04 | `get_record` answers the same full detail for the plan kinds. `helper` and `review` join `task`, `step`, `vision_area`, `obstacle`, `partner` and `message`. |
| FR-147-05 | Readable fields come from a fixed list per kind. A field added to the app later is not shown until it is put on that list. |

### 6.2 Phase 2: details on add and update

| ID | Requirement |
|---|---|
| FR-147-06 | Vision area: add takes the vision statement and letter rank. |
| FR-147-07 | Dream: add takes letter rank, moonshot and its vision, schedule mode and image link; update takes the image link. |
| FR-147-08 | Goal: add takes letter rank, status, schedule mode, moonshot and its vision, and the life area; update takes moonshot, its vision and the life area. |
| FR-147-09 | Step: add takes description, priority, complex, hours, resources, starts after and kind of gap; update takes resources, starts after, kind of gap and planned week. |
| FR-147-10 | Task: add takes letter rank, hours, planned week, status and blocker reason; update takes letter rank and planned week. |
| FR-147-11 | Obstacle: letter rank, root cause and creative alternatives. Partner: offer type, main motivator and work style. |
| FR-147-12 | Message: word picture, objections and answers, social proof, value comparison, call to action, their loss, my proof, next step, result, no follow-up, and the obstacle and helper it is for. |
| FR-147-13 | Review: letter rank, week start, next week's focus, draft, top three items, dream decisions, the ten diligence answers and their note, and the top verse. |
| FR-147-14 | `""` clears an optional text, choice or date, and null or `""` an optional number. Undo puts a field that was empty back to empty. |
| FR-147-15 | A change to a step's backup path, switch sign, path in use or planned week can be undone for 7 days. |
| FR-147-16 | Batches and the in-app assistant take the same new fields, because they run the same tools. |

### 6.3 Phase 3: the whole Streamline review

| ID | Requirement |
|---|---|
| FR-147-17 | `get_insight` view `streamline_preview` with a goal or step code answers what a review would cover, its size, about how long it takes, and whether one is already open. |
| FR-147-18 | `start` takes `boil_it_down`. When a review is already open, the refusal names its id so Claude can continue it. |
| FR-147-19 | An item is named by its id or its code (S- or T-). |
| FR-147-20 | New actions: `answer_many` (same stage 1 answers for several items), `merge_item`, `simplify_item`, `repeat_item`. |
| FR-147-21 | `delete_item` and `merge_item` refuse to leave the goal or step with nothing open, unless the person agreed and `confirm_empty` is true. |
| FR-147-22 | `apply_batch` saves up to 50 actions of the current stage at once, **all or none**. `undo_batch` takes a batch back while its stage is current, for 24 hours. View `batches` lists them. |
| FR-147-23 | View `next` says what to do now: the stage, its question, and each item left with what is missing. View `summary` gives the result figures. |
| FR-147-24 | A Streamline action answers in short: the review, its stage, what is left and the changed item. `get_record` gives everything. |
| FR-147-25 | New kind `streamline_ground` (Boil it down; its id is the review's): `save_goal`, `save_belief`, `save_part`, `save_option`, `remove`, `restore`, `order_beliefs`, `test_option`, `complete`, `not_needed`. Saving an entry that exists changes only the fields sent. |
| FR-147-26 | New kind `streamline_candidate`: the goals and steps worth a review and why, with `dismiss` ("Not now", 90 days) and `undo_dismiss`. |

### 6.4 Phase 4: archive gaps and guidance

| ID | Requirement |
|---|---|
| FR-147-27 | A verse and a criticism entry can be archived and restored with `archive_item` and `restore_item`, and undone. A contact log entry that was removed comes back with its new action `restore`. |
| FR-147-28 | A new prompt, "Streamline a goal or step", leads the person through a review stage by stage and asks before each change. |
| FR-147-29 | The connector's instructions tell Claude about the stages, the full reads and the refusal of unknown fields. |

### 6.5 Business Rules

| ID | Rule |
|---|---|
| BR-147-01 | The connector never does what the app refuses. Stage order, required answers, limits and ownership stay in the services. |
| BR-147-02 | Obstacle conflict and criticism fields, partner warning signs and a dream's decision check never leave through the connector. |
| BR-147-03 | Claude asks before each change, and says first when an action is not undone by `undo_change`. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-147-01 | 59 tools; the full `describe_kinds` answer under 8 KB. A kind with more than five actions gives their number there; asking with the kind names them. |
| NFR-147-02 | No Flyway migration and no change to the REST API. |
| NFR-147-03 | Another person's review, item or code answers "not found". |
| NFR-147-04 | Private text is never written to the change history by a Streamline action. |
| NFR-147-05 | Earlier calls that used documented fields keep working. |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-147-01 | `update_task` with `titel` is refused, names `title` among the allowed fields, and the task is unchanged. |
| AC-147-02 | In a batch, a row with an unknown field is refused and the other rows are saved. |
| AC-147-03 | `get_item` on a partner and `get_record` on an obstacle, message, review and helper show the saved text; the fields of BR-147-02 are absent. |
| AC-147-04 | Every new field in 6.2 can be set and read back. |
| AC-147-05 | Undo of an edit that first filled an empty field leaves it empty again, the backup path included. |
| AC-147-06 | A review runs from `start` with Boil it down to `COMPLETED` using only the connector. |
| AC-147-07 | A batch with one refused action saves nothing; a good batch can be undone. |
| AC-147-08 | Cutting the last open item needs `confirm_empty`. |
| AC-147-09 | A second person cannot read or change the review. |
| AC-147-10 | An archived verse comes back with `restore_item`, and a removed contact log entry with `restore`. |

## 9. Timeline

| Phase | Work | Proof |
|---|---|---|
| 1 | Strict input, full reads | AC-147-01 to 03 |
| 2 | Details on add and update, exact undo | AC-147-04, 05 |
| 3 | The whole Streamline review | AC-147-06 to 09 |
| 4 | Archive gaps, prompt, documents, baselines | AC-147-10, full test suites |

## 10. Risks

| Risk | Answer |
|---|---|
| A connected Claude sends a field that was ignored before and is now refused | The refusal lists the allowed names, so Claude can correct the call at once |
| Full reads send more text to Claude | Only one record at a time, from a fixed list of fields; lists stay short |
| A large review makes long answers | Actions answer in short (FR-147-24) |
| A batch stops halfway | All or none inside the connector (D-147-2) |

## 11. Decisions

| ID | Question | Choice |
|---|---|---|
| D-147-1 | New tools, or more reach in the tools we have? | The tools we have: nothing new to approve |
| D-147-2 | The app keeps the actions saved before a batch fails. The same for Claude? | No. All or none: Claude can correct the batch and send it again without guessing what was saved |
| D-147-3 | Ignore unknown fields, warn, or refuse? | Refuse: a warning is easy to miss, and a change the person agreed to must not be lost |
| D-147-4 | May Claude change Boil it down? | Yes. It is plan data, under the same permission as the rest of the review |
