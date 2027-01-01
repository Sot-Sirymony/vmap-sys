# Business Requirements Document

> **Document note:** BRD **V151.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v147.md](BRD_VMS_v147.md) to [BRD_VMS_v149.md](BRD_VMS_v149.md). It was renumbered from V148, because other
> releases took the numbers before it. V149 shipped five of the six actions in 6.3 at the same time; their names and inputs are
> kept, and this release gives them one implementation with the rules below. Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request of 1 Jan 2027: improve the MCP connector so it works with the full
> functionality of the **Obstacle** feature, and can adjust the details of create, read, update and delete.
>
> **Changes to earlier rules:** the four yes-or-no answers about a conflict may be read and set by Claude (BRD 147
> BR-147-02 kept them in the app). The written conflict and criticism notes still never leave the app.
>
> **Checked against** `main` at `e263ef1` by reading the connector (`service/connector/mcp`), the obstacle services and
> the obstacle screens. The live connector was not called.
>
> **Document ID:** BRD_VMS_v151 · **Status:** built (phases 1 to 4), UAT pending: [UAT_V151.md](../UAT_V151.md) ·
> **Date:** 1 Jan 2027

---

## 1. Executive Summary

Claude can add an obstacle, change its words and link a helper. The rest of the obstacle's life still happens in the
app: finding the ones that need attention, moving one to another step, asking someone for help, writing down the
answer, and turning the obstacle into a step. Two undo cases also do not put back what was there.

- **Business Objective:** a person can take an obstacle from "I am stuck" to "solved" by talking to Claude.
- **Project Scope:** the MCP connector in the backend. The in-app assistant uses the same tools, so it gains them too.
- **Guarantee:** the same services, ownership checks, permissions and business rules as the app. No database change, no
  new tool name, no new permission.
- **Key Stakeholders:** product owner, people who connect Claude, developer.

## 2. Project Background

### 2.1 What works today and what is missing

| Operation | Today | Missing (V151) |
|---|---|---|
| **Create** | On one step or task, with its texts, type and severity | Status, helpers at once, a type guessed from the title, a partner conflict that sits on a dream |
| **Read** one | Texts, rank, helpers, story | Where it sits and whether it needs a step, who the next step is about, when each helper was asked, the follow-up task, what closing still needs |
| **Read** many | All active ones in one list | By dream, goal, step or task; by state; archived ones |
| **Update** | Texts, type, severity, rank, status | The step or task it sits on; the four conflict answers, without which a PARTNER obstacle can never be Resolved |
| **Delete** | Archive and restore by id | Finding the id of an archived one |
| **Undo** | 7 days | A task freed by solving its obstacle stays In Progress; an undo of "Asked" may be refused as "changed since" |
| **Work on it** | Link a helper, draft a message | Ask for help in one go, write down the answer, make a step of it, add a task or step for a helper |

### 2.2 The life of an obstacle

```text
Add → find help → ask → wait or follow up → write down the answer → solve (root cause) or accept (three other ways)
```

The app works out the next step of each open obstacle. Claude shows it and offers it.

## 3. Business Objectives

| ID | Objective | Measure | Target |
|---|---|---|---|
| BO-151-1 | Claude finds the obstacle that needs attention | States of the Obstacles page that Claude can list | all |
| BO-151-2 | Claude can change what the app's form changes | Obstacle form fields, except those in 4.2 | all |
| BO-151-3 | An obstacle is worked to its end in conversation | Obstacle actions of the app the connector offers | all, without the app's own AI |
| BO-151-4 | Undo puts back what was there | Obstacle edits in section 6.2 | all, except as BR-151-04 says |

## 4. Project Scope

### 4.1 In scope

1. **Phase 1: find and read.**
2. **Phase 2: every detail on create and update, and exact undo.**
3. **Phase 3: work on an obstacle: ask, answer, make a step, add an action.**
4. **Phase 4: guidance, documents and tests.**

### 4.2 Out of scope

- The written conflict and criticism notes of an obstacle: they name other people and stay in the app.
- Permanent delete. "Delete" always archives (BR-12).
- Calling the app's own AI help for obstacles from the connector. Claude does that thinking itself.
- New screens, new permissions, database changes.

## 5. Assumptions and Constraints

- The number of tools stays 59 (D-147-1). New reach goes into existing tools and into the kind `obstacle`.
- The full `describe_kinds` answer stays under 8 KB (NFR-74-01).
- One tool call is one transaction: a refused write changes nothing.
- Obstacles have no code in the app, so Claude names them by id.

## 6. Functional Requirements

### 6.1 Phase 1: find and read

| ID | Requirement |
|---|---|
| FR-151-01 | `list_records` with kind `obstacle` takes `parent`: a dream, goal, step or task code. It answers the obstacles on it and below it. |
| FR-151-02 | It takes `filter`: `open`, `closed`, `needs_step` (not on a live step or task), or the next step: `find_help`, `ask`, `waiting`, `follow_up`, `write_answer`, `close`. An unknown filter is refused with the allowed ones. |
| FR-151-03 | `include_archived` also lists archived obstacles, so one can be found and restored. |
| FR-151-04 | Each row says where the obstacle sits, its next step, and whether it needs a step. |
| FR-151-05 | `get_record` adds: where it sits, the next step and its helper, the follow-up task or step, created and updated times, and for each helper the day asked, the action and whether it is archived. |
| FR-151-06 | For an open obstacle, `get_record` says what is still missing to mark it Resolved and to mark it Accepted. |
| FR-151-07 | New view `related`: the person's solved obstacles of the same type, with their root cause and other ways around. |

### 6.2 Phase 2: every detail, and exact undo

| ID | Requirement |
|---|---|
| FR-151-08 | `add_obstacle` takes status and up to 10 helpers, each with help status and note. The type may be left out; the app then guesses it from the title. |
| FR-151-09 | `update_obstacle` takes `step` or `task`: the obstacle moves there, and its goal and dream follow. |
| FR-151-10 | Both take `dream`, for a partner conflict that sits on no step. The app's rule decides whether that is allowed. |
| FR-151-11 | Both take the four conflict answers: `no_character_attacks`, `stayed_on_incident`, `no_threats_or_sarcasm`, `defined_win_win`. They are shown for a PARTNER obstacle. |
| FR-151-12 | When solving an obstacle moves its task out of Blocked, the answer says so. When its step or task is still Blocked, the answer says that too. |
| FR-151-13 | Undo of that change makes the task Blocked again with its old reason, if the task is still In Progress. |
| FR-151-14 | Undo of a helper link compares the helper, help status and note only, so the day the app stamps by itself does not block it. |
| FR-151-15 | Batches and the in-app assistant take the same fields, because they run the same tools. |

### 6.3 Phase 3: work on an obstacle

Actions of the kind `obstacle`, run with `run_action` and the obstacle's id:

| ID | Action | What it does |
|---|---|---|
| FR-151-16 | `ask_for_help` | Saves the message to a helper or to a person by name, linked to the obstacle. As a draft it also answers the text ready for email; with `mark_sent` the helper becomes Asked, with a follow-up date. |
| FR-151-17 | `record_answer` | Writes down WILL_HELP, NOT_NOW (with a new date) or CANNOT_HELP on the message, the helper and the partner together. Answers what was there before. |
| FR-151-18 | `undo_answer` | Takes an answer back, with the `undo` that `record_answer` gave. |
| FR-151-19 | `find_help_step` | Turns the obstacle into a "find help" step, if wanted with a partner to find. The obstacle moves to that step and is In Progress. |
| FR-151-20 | `add_action` | Adds a task or step that acts on one helper; the help status follows it. |
| FR-151-21 | `release_expectation` | Marks the expectation behind a partner conflict as let go. It cannot be taken back. |

### 6.4 Phase 4: guidance

| ID | Requirement |
|---|---|
| FR-151-22 | A new prompt, "Clear an obstacle", leads from choosing one to closing it and asks before each change. |
| FR-151-23 | The connector's instructions tell Claude how to find, work on and close an obstacle. |

### 6.5 Business Rules

| ID | Rule |
|---|---|
| BR-151-01 | The connector never does what the app refuses. Resolved needs a root cause, and for PARTNER the four answers; Accepted needs three other ways. |
| BR-151-02 | Written conflict and criticism notes never leave through the connector, in any read, answer or history. |
| BR-151-03 | VMS sends nothing. `mark_sent` is used only after the person says they sent the message. |
| BR-151-04 | An obstacle that got a place cannot lose it again, as in the app. Undo of a first placing is refused with that reason. A helper that is unlinked and put back by undo has its status and note again, but not its link to a follow-up task. |
| BR-151-05 | Claude asks before each change, and says first when an action is not undone by `undo_change`. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-151-01 | 59 tools; the full `describe_kinds` answer under 8 KB. |
| NFR-151-02 | No Flyway migration and no change to the REST API. |
| NFR-151-03 | Another person's obstacle, helper or message answers "not found". |
| NFR-151-04 | Message text and answers are never written to the change history by an action. |
| NFR-151-05 | Earlier calls that used documented fields keep working. |

## 8. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-151-01 | The list by dream, by task and by each state shows the right obstacles; an unknown filter is refused. |
| AC-151-02 | An archived obstacle is found with `include_archived` and restored. |
| AC-151-03 | `get_record` names what is missing to resolve and to accept, and never shows a written conflict note. |
| AC-151-04 | An obstacle is added with two helpers and In Progress; without a type it gets one. |
| AC-151-05 | A move to another step changes goal and dream too, and undo puts all back. |
| AC-151-06 | A PARTNER obstacle is refused as Resolved without the four answers and accepted with them. |
| AC-151-07 | Solving the last obstacle of a Blocked task frees it; undo makes it Blocked again with the same reason. |
| AC-151-08 | A link set to ASKED can be undone. |
| AC-151-09 | Ask, answer and undo of the answer change message, helper and partner as in the app. |
| AC-151-10 | An obstacle becomes a step, and a helper gets a task. |
| AC-151-11 | A second person cannot read or act on the obstacle. |

## 9. Timeline

| Phase | Work | Proof |
|---|---|---|
| 1 | Find and read | AC-151-01 to 03 |
| 2 | Every detail, exact undo | AC-151-04 to 08 |
| 3 | Ask, answer, make a step, add an action | AC-151-09 to 11 |
| 4 | Prompt, instructions, documents, baselines | full test suites |

## 10. Risks

| Risk | Answer |
|---|---|
| Claude marks a message as sent that was not | The action defaults to a draft, and its text says to ask first (BR-151-03) |
| A written conflict note leaks through an action's answer | Every obstacle answer is built from a fixed list of fields; a test checks it |
| An undo brings a task back to Blocked after the person went on with it | Only while the task is still In Progress (FR-151-13) |

## 11. Decisions

| ID | Question | Choice |
|---|---|---|
| D-151-1 | May Claude read and set the four conflict answers? | Yes. They are yes or no and name nobody, and without them a PARTNER obstacle cannot be closed |
| D-151-2 | New tools for ask and answer, or actions of the kind? | Actions: nothing new to approve (D-147-1) |
| D-151-3 | Give obstacles a code such as O-001? | Not now. It needs a database change; the id works |
