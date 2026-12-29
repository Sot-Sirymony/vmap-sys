# Business Requirements Document

> **Document note:** BRD **V138.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v70.md](BRD_VMS_v70.md) and to V135 (the window of a record). Everything there stays in force unless a
> requirement below changes it.
>
> **Source:** the product owner's request of 29 Dec 2026: "add comments on goals and steps too".
>
> **Changes to earlier rules:** D-135-3 (notes on tasks only) no longer holds.
>
> **Document ID:** BRD_VMS_v138 · **Status:** built; UAT to do · **Date:** 29 Dec 2026

---

## 1. Executive Summary

A person can write comments on their own goals and steps, in the same place where a task has its notes.

## 2. Scope

**In scope:** adding, reading and removing one's own comments on a goal or step.

**Out of scope:** changing the text of a comment; comments on dreams; answers to a coach's comment; the Excel file; the
Claude connector.

## 3. Decisions

| ID | Decision taken in the build | Other choice |
|---|---|---|
| D-138-1 | Comments are private: a coach, a shared plan and the Claude connector do not show them. The window says so | A coach reads them too |
| D-138-2 | A task keeps its notes in its progress log | Move them to the new table |

## 4. Functional Requirements

| ID | Requirement |
|---|---|
| FR-138-01 | A goal or step of one's own takes comments of 1 to 2,000 characters |
| FR-138-02 | They are written under **Activity** and stand in **All** and **Comments**, together with the coach's comments, newest first |
| FR-138-03 | A comment is removed with one press. **Undo** brings it back |
| FR-138-04 | A goal or step that is archived or opened to look only takes no comment |
| FR-138-05 | The comments are in the person's data export, and are deleted with the account and with a goal or step that is deleted for good |

## 5. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-138-01 | Another person's goal, step or comment answers 404 |
| NFR-138-02 | Every new string has a Khmer draft and a review file |
| NFR-138-03 | On a phone the Remove button is at least 44 by 44 pixels |

## 6. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-138-01 | A comment written on a step is there after a reload |
| AC-138-02 | A removed comment comes back with Undo |
| AC-138-03 | Another person cannot read, add or remove one |
