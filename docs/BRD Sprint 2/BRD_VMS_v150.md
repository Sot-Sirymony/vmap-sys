# Business Requirements Document

> **Document note:** BRD **V150.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v148.md](BRD_VMS_v148.md) (numbers 148 and 149 went to other connector work), [BRD_VMS_v147.md](BRD_VMS_v147.md) and [BRD_VMS_v134.md](BRD_VMS_v134.md). Everything there stays in force unless a
> requirement below changes it.
>
> **Source:** the product owner's request of 1 Jan 2027: improve the MCP connector so it works with the full
> functionality, including **My situation**, and can adjust create, read, update and delete in detail.
>
> **Changes to earlier rules:** V134 left My situation out of the connector (4.2), and BR-134-2 left costs and money out.
> V150 lets the **owner** open both to Claude with a new permission that is off until ticked. Coach pages, shared plans,
> reports and the in-app assistant are unchanged.
>
> **Checked against** `main` at `e263ef1` by comparing the REST endpoints with the connector, and by reading the live
> plan through the connector (read only).
>
> **Document ID:** BRD_VMS_v150 · **Status:** built (phases 1 to 4), UAT pending: [UAT_V150.md](../UAT_V150.md) ·
> **Date:** 1 Jan 2027

---

## 1. Executive Summary

Claude can work with the plan and a full Streamline review, but it does not know who the person is today. **My
situation**, what each step costs, the money for a dream, the early warnings and the way a gap becomes an action are all
app only. V150 brings them to the connector, row by row.

- **Business Objective:** a person can describe their situation, see what stands between it and a dream, and act on it,
  by talking to Claude.
- **Project Scope:** the MCP connector, one permission on the connect page and in Connected apps.
- **Guarantee:** the same services, ownership checks and business rules as the app. No database change, no new tool name.
- **Key Stakeholders:** product owner, people who connect Claude, developer.

## 2. Project Background

| Area | Before V150 | V150 |
|---|---|---|
| My situation: work, background, skills, resources, own fields | App only | Read, add, change and remove, one row or field at a time |
| Step cost and payment | App only | Read, set, mark paid, take back |
| Money for a dream | App only | Read and save |
| Early warnings | App only | Read, hide and show |
| Top 3 gaps, next action, cover | App only | Set, change and remove |
| "Find help" step from a step's gap or an obstacle | App only | Add |
| "Is this dream about work or study?" | App only | Set |

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-150-1 | Claude can keep My situation up to date | Parts and own fields Claude can change, except marked ones | all |
| BO-150-2 | A gap leads to an action in conversation | Top 3, next action and cover offered | all |
| BO-150-3 | Money problems are seen and fixed in conversation | Cost, money and warning actions offered | all |
| BO-150-4 | Nothing private leaves without permission | Situation or amounts answered without the permission, or from a marked part | 0 |

## 4. Project Scope

### 4.1 In scope

1. **Phase 1:** the permission.
2. **Phase 2:** My situation.
3. **Phase 3:** step cost, dream money, early warnings.
4. **Phase 4:** gaps to actions, documents and tests.

### 4.2 Out of scope

- Resume and cover letter files, reading them, and the pasted text: they stay in the app.
- Sharing My situation with a coach, and changing **Don't send to AI** or **Keep private**.
- Moving a six-chain weakness to inner blockers. Permanent delete of plan items (BR-12). The in-app assistant's permissions.
- New tables, new tool names.

## 5. Assumptions and Constraints

- 59 tools. New reach is kinds and actions of `describe_kinds`, whose full answer stays under 8 KB.
- One tool call is one transaction.
- Actions are not undone by `undo_change`. Their text is never kept in the change history.
- AI consent (Settings → AI) is needed, as for reflections.

## 6. Functional Requirements

### 6.1 Phase 1: permission

| ID | Requirement |
|---|---|
| FR-150-01 | A new scope `situation`, shown on the connect page as **Read and change My situation and money**, unticked. Changing also needs **Add and change items**. |
| FR-150-02 | Without it, or without AI consent, the kinds of phases 2 and 3 are refused; without the scope they are not listed. |
| FR-150-03 | Connected apps shows **Can read My situation and money** with **Stop sharing My situation**, which takes effect on the next call. |

### 6.2 Phase 2: My situation (kind `my_situation`)

| ID | Requirement |
|---|---|
| FR-150-04 | `get_record` answers work, background, skills, resources, hours a week, every row with its id, and own fields. |
| FR-150-05 | A part marked **Don't send to AI** is answered only by name, in `not_sent`, and cannot be changed by Claude. A marked own field is not answered, cannot be changed or removed, and stays as it was. |
| FR-150-06 | `update_part` changes only the fields sent of one part; `""` clears one. A field of another part is refused. |
| FR-150-07 | `add_row`, `change_row`, `remove_row`: one row of earlier roles, education, certificates, languages, skills or people. A partner or helper is named by its P- or H- code. |
| FR-150-08 | `add_field`, `change_field`, `remove_field`: own fields, at most 10. `still_right` records that the page is still true. |
| FR-150-09 | A removed row or field is gone for good, as in the app. The answer holds what was removed, so it can be added again. Claude asks first. |

### 6.3 Phase 3: costs, money, warnings

| ID | Requirement |
|---|---|
| FR-150-10 | Kind `step_cost` (a step): read; `set_cost` (`""` = not known, 0 = free), `pay`, `undo_payment`. |
| FR-150-11 | Kind `dream_money` (a dream): read with totals by goal and step; `save` needs `money_left` (saving starts the count again, so it is never reused in silence); currency and monthly amount are kept when not sent. |
| FR-150-12 | Kind `early_warning` (a dream): list; `hide` until its figures change, and `show`. |
| FR-150-13 | Each action answers the value before it, so the person can put it back. |

### 6.4 Phase 4: gaps to actions (plan permission)

| ID | Requirement |
|---|---|
| FR-150-14 | `self_assessment` actions: `set_top_gap` (at most 3), `set_next_action` (a step, a task, or a new step), `set_cover`, `remove_cover`; view `helper_matches`. Removing what a cover created needs **Archive and restore**. |
| FR-150-15 | `strengths` action `set_about_work`. |
| FR-150-16 | `step` action `add_gap_step` and `obstacle` action `convert_to_step` make a "find help" step, with an optional partner to contact. |

### 6.5 Business Rules

| ID | Rule |
|---|---|
| BR-150-01 | The connector never does what the app refuses. |
| BR-150-02 | Costs, money and the situation are answered only by the kinds of phases 2 and 3; plan tools still leave them out. |
| BR-150-03 | The in-app assistant does not receive them (BR-134-9 stays). |

**Known, unchanged:** `export_file` still gives the one-time download link of the Excel workbook (with step costs) and,
with the reflections permission, of the account export, as before V150. The file is for the person; its content is not
in Claude's answer. Whether these links should also need `situation` is open (D-150-5).

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-150-01 | 59 tools; `describe_kinds` under 8 KB; no Flyway migration. |
| NFR-150-02 | Another person's record or id answers "not found". |
| NFR-150-03 | No situation text or amount is written to the change history or a log. |
| NFR-150-04 | Earlier connections keep working; they gain the new permission only by connecting again. |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-150-01 | Without the permission, `get_record my_situation` is refused. With it and AI consent, it answers. |
| AC-150-02 | After **Stop sharing My situation**, the next call is refused. |
| AC-150-03 | Adding, changing and removing a skill through Claude shows on the page, and other rows are unchanged. |
| AC-150-04 | A marked part and a marked field are never answered and survive every change. |
| AC-150-05 | A cost can be set, paid and taken back; money saved shows totals and a warning, which can be hidden and shown. |
| AC-150-06 | A gap goes into the top 3, gets a next action and a cover, and the cover can be removed. |
| AC-150-07 | A step with a written gap gets a "find help" step before it; an obstacle becomes a step. |
| AC-150-08 | A second person cannot read or change any of it. |

## 9. Timeline

| Phase | Work | Proof |
|---|---|---|
| 1 | Permission | AC-150-01, 02 |
| 2 | My situation | AC-150-03, 04 |
| 3 | Costs, money, warnings | AC-150-05 |
| 4 | Gaps to actions, documents, tests | AC-150-06 to 08 |

## 10. Risks

| Risk | Answer |
|---|---|
| Private data is sent to Anthropic | Own permission, off by default; AI consent; marked parts never sent; one switch to stop |
| A part is overwritten by a partial change | The connector starts from what is saved and changes only what was sent |
| A removed row cannot be undone | Claude asks first; the answer holds the removed row |

## 11. Decisions

Chosen by the developer while building, for the product owner to confirm at UAT.

| ID | Question | Choice |
|---|---|---|
| D-150-1 | Which permission opens My situation and money? | A new one, off by default. Not the plan or reflections permission |
| D-150-2 | May Claude send parts marked Don't send to AI? | Never, and it cannot unmark them |
| D-150-3 | Resume files through Claude? | No |
| D-150-4 | Undo for situation changes? | No: the text is not kept in the change history. The answer holds the old value |
| D-150-5 | Should `export_file` need `situation` for files that hold amounts? | **Open**, for the product owner |
