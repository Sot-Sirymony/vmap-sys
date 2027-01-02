# Business Requirements Document

> **Document note:** BRD **V129.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions. Everything in those documents stays in force
> unless a requirement below changes it. V129 is a fix: an optional date that was chosen in a window can be **cleared**
> again.
>
> **Source:** the product owner's report of 28 Dec 2026: "I can't clear the date on the modals" (Task).
>
> **Checked against** `main` at `d994303`, by reading the source. The problem was **not yet reproduced on a device**;
> Phase 1 does that first.
>
> **Document ID:** BRD_VMS_v129 · **Status:** Built; UAT to do · **Date:** 28 Dec 2026

---

## 1. Executive Summary

A person adds a start date to a task, then wants no start date. The task window has no control for this. V129 gives
every optional date a **Clear** button.

- **Project Name:** Clear a date.
- **Business Objective:** A date added by mistake, or no longer true, can be removed on any phone or computer.
- **Project Scope:** The date fields of the create and edit windows.
- **Key Stakeholders:** Product owner, users, coaches, developer.
- **Feasibility:** **Possible.** No new table, API or library is expected.

## 2. Project Background

| Topic | Today (read in the code) |
|---|---|
| Date fields in windows | The browser's own date input (`<Input type="date">`). The app adds no Clear button |
| Clearing | Depends on the browser: some calendars offer Clear, others do not (for example iPhone and Mac Safari) |
| Task window | Start Date is optional; Due Date is required |
| Step window | Target Date is **required** in the form (`StepFormFields.tsx`), but the server accepts a blank one and the Steps table shows it as optional |
| Saving | An empty optional date is already saved as "no date" by the server (Task, Step, Goal, Dream) |
| Planned week | Already has its own **Clear** button (`PlannedWeekField.tsx`) |
| Record window | A date is saved when the field is left. A date with only one part deleted goes back to the old date |

- **Business Problem:** An optional date, once set, can be hard or impossible to remove. The wrong date then drives the
  Timeline, Today and reports.
- **Business Opportunity:** One shared field fixes every window at once.

## 3. Business Objectives

| ID | Objective | Measure |
|---|---|---|
| BO-129-1 | Remove an optional date | One press, on every supported browser |
| BO-129-2 | Same behaviour everywhere | Every window with an optional date uses the same field |

## 4. Project Scope & Deliverables

**In scope:** optional dates in the task, step, goal and dream windows (create and edit), the record window, and the
follow-up, contact point and meeting task dates in windows; phone and desktop; English and Khmer.

**Out of scope:** making a required date optional (except D-129-2); a new calendar or date picker; date filters on
list pages; changing many records' dates at once; the AI and Plan Builder review screens.

| ID | Deliverable |
|---|---|
| DL-129-1 | A shared date field with a Clear button |
| DL-129-2 | The windows in scope using it |
| DL-129-3 | Tests, CHANGELOG, User Guide, `docs/UAT_V129.md` |

## 5. Assumptions & Constraints

- The browser's own date input and calendar stay. The app adds only the Clear button.
- The rules in `CLAUDE.md` stay: a task must have a due date.
- `DESIGN.md` sets the colours, sizes and controls.

### 5.1 Decisions

Taken as proposed when the product owner asked for all phases to be built (28 Dec 2026); they can still be changed.

| ID | Question | Options | Choice |
|---|---|---|---|
| D-129-1 | Can a task's Due Date be cleared? | **A.** No, it stays required. **B.** Yes. | **A**: overdue, Today and the week plan depend on it |
| D-129-2 | Can a step's Target Date be left blank or cleared in the step window? | **A.** Yes, as the server and the table already allow. **B.** No, keep it required. | **A**: "a step may wait for its date" (product owner, 28 Nov 2026) |
| D-129-3 | How is a date cleared? | **A.** A Clear button beside the field. **B.** Rely on the browser's calendar. | **A**: B is the problem today |

## 6. Functional Requirements

| ID | Requirement |
|---|---|
| FR-129-01 | An optional date field that holds a date shows a **Clear** button. An empty field, a required field and a locked field show none. |
| FR-129-02 | Pressing Clear empties the field. The field keeps the focus. |
| FR-129-03 | In a create or edit window, the empty date is stored only when the person saves. Closing without saving keeps the old date. |
| FR-129-04 | In the record window, Clear saves at once and offers **Undo** for ten seconds, as a changed date does. |
| FR-129-05 | Fields with Clear: Task start date; Step start and target date; Goal start and target date; Dream start and target date; contact point due date; meeting task due date; message follow-up date. |
| FR-129-06 | Task Due Date has no Clear button and stays required. |
| FR-129-07 | The step window accepts an empty Target Date, when creating and editing. |
| FR-129-08 | Where the server refuses a save without a date, the window stays open and shows the reason beside the field. |

## 7. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-129-01 | Clear is reached and used by keyboard, and a screen reader reads it with the field's name ("Clear Start Date"). |
| NFR-129-02 | On a phone, the button meets the touch size in `DESIGN.md` and does not cover the browser's calendar control. |
| NFR-129-03 | All new text is in English and Khmer. |
| NFR-129-04 | Light and Dark both pass the accessibility checks. |

## 8. User Acceptance Criteria

| ID | Criterion | Requirement |
|---|---|---|
| AC-129-01 | I edit a task with a start date, press Clear and Save. Opened again, it has no start date. | FR-129-01 to 03 |
| AC-129-02 | I press Clear, then Cancel. The task keeps its start date. | FR-129-03 |
| AC-129-03 | In the record window I clear a date, then press Undo. The date is back. | FR-129-04 |
| AC-129-04 | The task's Due Date has no Clear button. | FR-129-06 |
| AC-129-05 | I clear a step's target date and save it. | FR-129-05, 07 |
| AC-129-06 | I can do AC-129-01 on an iPhone and in Safari on a Mac. | BO-129-1 |

## 9. Project Timeline and Deliverables

| Phase | Work | Requirements |
|---|---|---|
| 1 Task | Reproduce on the reported device, shared field, task window and record window | FR-129-01 to 04, 06 |
| 2 Others | Step, goal, dream and the other windows | FR-129-05, 07, 08 |
| 3 Finish | Keyboard, phone, Khmer, tests and documents | NFR-129-01 to 04 |

## 10. Risks and Mitigation Strategies

| Risk | Mitigation |
|---|---|
| Two Clear controls where the browser already has one | They do the same thing; accept it |
| A step without a target date is missed by date views | The Timeline already lists undated items |
| A half-typed date is taken as empty | A half-typed date is not saved, as today (V112, FR-112-07) |
| The report was about a case not covered here | Phase 1 confirms the window, field and device first |

## 11. Project Team

| Role | Responsibility |
|---|---|
| Product owner | Reports the problem, decides D-129-1 to D-129-3, accepts the fix |
| Developer (Claude Code) | Builds, tests and documents |

## 12. Project Sign Off Sheet

| Name | Role | Decision | Date |
|---|---|---|---|
| | Product owner | | |
