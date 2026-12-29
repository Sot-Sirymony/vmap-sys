# Business Requirements Document

> **Document note:** BRD **V139.0.0** for the Vision Mapping Management System (VMS). It adds to
> [BRD_VMS_v138.md](BRD_VMS_v138.md). Everything there stays in force unless a requirement below changes it.
>
> **Source:** the product owner's request of 29 Dec 2026: "add comments on dreams too".
>
> **Changes to earlier rules:** V138 left comments on dreams out of scope; they are now in.
>
> **Document ID:** BRD_VMS_v139 · **Status:** built; UAT to do · **Date:** 29 Dec 2026

---

## 1. Executive Summary

A person can write comments on their own dreams, as on their goals and steps.

## 2. Scope

**In scope:** adding, reading and removing one's own comments in the window in which a dream is changed.

**Out of scope:** changing the text of a comment; comments in the form of a new dream; the Excel file; the Claude connector.

## 3. Decisions

| ID | Decision taken in the build | Other choice |
|---|---|---|
| D-139-1 | Comments are private, as in D-138-1 | A coach reads them too |
| D-139-2 | A comment is saved at once; it does not wait for **Save changes** | It is saved with the dream |

## 4. Functional Requirements

| ID | Requirement |
|---|---|
| FR-139-01 | A dream of one's own takes comments of 1 to 2,000 characters |
| FR-139-02 | They stand under the fields of the dream, together with the coach's comments on that dream, newest first |
| FR-139-03 | A comment is removed with one press. **Undo** brings it back |
| FR-139-04 | An archived dream takes no comment |
| FR-139-05 | The comments are in the person's data export, and are deleted with the account and with a dream that is deleted for good |

## 5. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-139-01 | Another person's dream answers 404 |
| NFR-139-02 | Every string has a Khmer entry; there are no new ones |

## 6. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-139-01 | A comment written on a dream is there after a reload, without **Save changes** |
| AC-139-02 | A removed comment comes back with Undo |
| AC-139-03 | Another person cannot read or add one |
