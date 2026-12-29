# Business Requirements Document

> **Document note:** BRD **V135.0.0** for the Vision Mapping Management System (VMS). It adds to the consolidated
> baseline, [BRD_VMS_v70.md](BRD_VMS_v70.md), and to the later versions, above all V41 (the record window), V98 (kept
> drafts), V112 (dates), V115 (the way on) and V121 (working in place). Everything there stays in force unless a
> requirement below changes it. V135 **changes how the window of a record looks and saves**. It removes no field.
>
> **Source:** the product owner's request of 29 Dec 2026, with the mock "Vision Map: Modern Step Detail Modal".
>
> **Changes to earlier rules:** fields of a goal, step or task no longer save one by one; **Save changes** sends them
> together (BRD 41 §5.1, FR-112-06). A dream that is changed no longer folds fields behind More details (FR-99-05); the
> form for a new dream is as before.
>
> **Document ID:** BRD_VMS_v135 · **Status:** built; UAT to do · **Date:** 29 Dec 2026

---

## 1. Executive Summary

Dreams, goals, steps, tasks, obstacles, helpers, partners and messages open in one window design: a bar at the top, the
work at the left, the details at the right, and the buttons always in view at the bottom.

## 2. Objectives

- The same window on every page, so that what is learned once works everywhere.
- A person sees whether something is not saved, and never loses a change by accident.

## 3. Scope

**In scope:** the window of every kind of record, its full page, the form of a dream that is changed, and the frame of all
other dialogs (soft blur behind, title bar with a line, 20px corners in Modern).

**Out of scope:** new data or API; comments a person writes on a goal or step (there is no place to keep them yet).

## 4. Decisions

| ID | Decision taken in the build | Other choice |
|---|---|---|
| D-135-1 | Status, checklist and what stands under a record are still saved at once, because they run business rules and other people's lists depend on them | Everything waits for Save changes |
| D-135-2 | The mock's blue, text colour and Inter are used in the Modern style with its default accent and tone; another style, accent or High contrast keeps its own | The mock's colours in every style |
| D-135-3 | Notes can be written on tasks only: they are kept in the task's progress log | A new table for comments on goals and steps |
| D-135-4 | A changed text is kept in the browser tab when the person goes to another record | Ask at every step |

## 5. Functional Requirements

| ID | Requirement |
|---|---|
| FR-135-01 | The window floats at the right, 1170px at most, with 20px corners and a blurred page behind; **Expand** uses the whole width and **Make smaller** goes back |
| FR-135-02 | Its top bar has the kind's icon, the path (vision area, dream, goal, step), copy link, expand, more actions and close |
| FR-135-03 | The main column has code, status, priority, title, the add buttons, description, the fields of the kind, what stands under it, and the activity |
| FR-135-04 | The side column, 365px, has cards that fold: Details, Support needed, Obstacles, Partners and messages |
| FR-135-05 | The status is a coloured button with a menu; the priority a soft badge with a flag |
| FR-135-06 | A step with a kind of gap shows an amber card "Decision needed" (or another kind) with the suggested helper; **Review gap** leads to its fields |
| FR-135-07 | Progress is a slider with its number when nothing stands under the record; otherwise it is worked out as before |
| FR-135-08 | A note can be added to a task under Activity |
| FR-135-09 | More actions has **Read-only view**, **Open as a page**, **Copy details** and **Export as JSON**; the export holds no ids or account data |
| FR-135-10 | Changed fields are kept together and sent by **Save changes**; the progress is sent last. The message has **Undo** for 10 seconds |
| FR-135-11 | A wrong date or an empty title is shown at its field, and nothing is sent |
| FR-135-12 | The foot is always in view: "Unsaved changes" or "All changes saved", **Cancel** and **Save changes** |
| FR-135-13 | Going to another record keeps the changes in this tab and says so |
| FR-135-14 | Cancel, Close, Escape and a press outside ask "Discard your changes?" when something is not saved |
| FR-135-15 | A dream is changed in the same two columns, from the map, a link or the Dreams page |
| FR-135-16 | Every other dialog has the blurred page behind and its title in a bar |
| FR-135-17 | An obstacle, helper, partner or message has its facts in the side column and its texts at full width; a partner's notes are shown too |

## 6. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-135-01 | WCAG 2.1 AA in light and dark; no blur in High contrast or with reduced transparency |
| NFR-135-02 | On a phone the window fills the screen in one column, with 44px controls |
| NFR-135-03 | Every new text has a Khmer draft: `docs/km-review-v135.csv` |
| NFR-135-04 | No change to the API or the database |

## 7. Acceptance Criteria

| ID | Criterion |
|---|---|
| AC-135-01 | At 1440px the window is 1170px and its side column 365px; Expand widens it |
| AC-135-02 | Two changed fields are saved with one press and are there after a reload |
| AC-135-03 | Escape with a change asks first; Keep editing keeps it, Discard changes drops it |
| AC-135-04 | A refused save says why in the foot and keeps what was typed |
| AC-135-05 | A coach sees no edit controls |
| AC-135-06 | No accessibility findings for a step, task, obstacle and dream in light and dark |
| AC-135-07 | At 360px there is no sideways scroll and the window fills the screen |
